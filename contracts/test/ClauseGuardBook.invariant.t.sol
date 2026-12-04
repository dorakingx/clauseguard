// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ClauseGuardBook} from "../src/ClauseGuardBook.sol";
import {ClauseGuardTestToken} from "../src/ClauseGuardTestToken.sol";

/// @dev Drives random sequences of create / fill / cancel / expire / policy update / pause /
///      deposit / withdraw / time travel, and keeps a shadow ledger to compare with the contract.
contract BookHandler is Test {
    ClauseGuardBook internal book;
    ClauseGuardTestToken internal quote;
    ClauseGuardTestToken internal base;
    address internal owner;
    address internal agent;
    address internal maker;

    bytes32[] public ids;
    uint256 internal nonce = 1;
    uint256 public ghostSpent;
    uint256 public ghostFills;
    uint256 public ghostCreates;

    constructor(ClauseGuardBook b, ClauseGuardTestToken q, ClauseGuardTestToken bs, address o, address a, address m) {
        book = b;
        quote = q;
        base = bs;
        owner = o;
        agent = a;
        maker = m;
    }

    function idsLength() external view returns (uint256) {
        return ids.length;
    }

    function create(uint128 q, uint128 b, uint32 ttl) external {
        ClauseGuardBook.Policy memory pol = book.policy();
        q = uint128(bound(q, 1, 30e6));
        // Mostly valid prices (base >= quote * 10/7), sometimes too high, to exercise both paths.
        b = b % 5 == 0 ? uint128(bound(b, 1, 200e6)) : uint128(uint256(q) * 2);
        ttl = uint32(bound(ttl, 1, 4000));
        uint256 n = nonce++;
        ClauseGuardBook.CreateParams memory p = ClauseGuardBook.CreateParams({
            epoch: book.epoch(),
            marketId: pol.marketId,
            strategyHash: pol.strategyHash,
            ruleHash: pol.ruleHash,
            quoteAmount: q,
            baseAmount: b,
            expiry: uint64(block.timestamp + ttl),
            nonce: n,
            decisionId: keccak256(abi.encode("d", n)),
            evidenceDigest: keccak256(abi.encode("e", n))
        });
        vm.prank(agent);
        try book.createOrder(p) returns (bytes32 id) {
            ids.push(id);
            ghostCreates += 1;
        } catch {}
    }

    function fill(uint256 i) external {
        if (ids.length == 0) return;
        // Prefer recent orders (more likely Open, current epoch, unexpired).
        uint256 k = ids.length > 3 ? ids.length - 1 - (i % 3) : i % ids.length;
        bytes32 id = ids[k];
        ClauseGuardBook.Order memory o = book.getOrder(id);
        vm.prank(maker);
        try book.fillOrder(id) {
            ghostSpent += o.quoteAmount;
            ghostFills += 1;
        } catch {}
    }

    function cancel(uint256 i) external {
        if (ids.length == 0) return;
        vm.prank(owner);
        try book.cancelOrder(ids[i % ids.length]) {} catch {}
    }

    function expire(uint256 i) external {
        if (ids.length == 0) return;
        try book.expireOrder(ids[i % ids.length]) {} catch {}
    }

    function updatePolicy(uint128 cap, bool changeRule) external {
        if (cap % 4 != 0) return; // policy changes are rarer than trading actions
        ClauseGuardBook.Policy memory pol = book.policy();
        pol.totalCap = uint128(bound(cap, 1, 400e6));
        if (pol.perOrderCap > pol.totalCap) pol.perOrderCap = pol.totalCap;
        if (changeRule) pol.ruleHash = keccak256(abi.encode(pol.ruleHash));
        vm.prank(owner);
        try book.setPolicy(pol) {} catch {}
    }

    function togglePause(uint8 p) external {
        vm.prank(owner);
        book.setPaused(p % 4 == 0);
    }

    function deposit(uint256 amt) external {
        amt = bound(amt, 1, 50e6);
        if (quote.balanceOf(owner) < amt) return;
        vm.prank(owner);
        book.deposit(amt);
    }

    function withdraw(uint256 amt) external {
        uint256 free = book.freeBalance();
        if (free == 0) return;
        amt = bound(amt, 1, free);
        vm.prank(owner);
        book.withdrawFreeBalance(amt);
    }

    function warp(uint32 dt) external {
        vm.warp(block.timestamp + bound(dt, 1, 900));
    }
}

contract ClauseGuardBookInvariantTest is Test {
    ClauseGuardBook internal book;
    ClauseGuardTestToken internal quote;
    ClauseGuardTestToken internal base;
    BookHandler internal handler;
    address internal owner = makeAddr("owner");
    address internal agent = makeAddr("agent");
    address internal maker = makeAddr("maker");

    function setUp() public {
        vm.warp(1_765_000_000);
        quote = new ClauseGuardTestToken("ClauseGuard Test USD", "cgUSD-T", owner, 1_000e6);
        base = new ClauseGuardTestToken("ClauseGuard Test YES", "cgYES-T", maker, 1_000_000e6);
        book = new ClauseGuardBook(owner, IERC20(address(quote)), IERC20(address(base)));
        vm.startPrank(owner);
        quote.approve(address(book), type(uint256).max);
        book.deposit(300e6);
        book.setPolicy(
            ClauseGuardBook.Policy({
                agent: agent,
                maker: maker,
                marketId: keccak256("m"),
                strategyHash: keccak256("s"),
                ruleHash: keccak256("r"),
                totalCap: 200e6,
                perOrderCap: 60e6,
                maxPriceNum: 7,
                maxPriceDen: 10,
                maxTtl: 3600
            })
        );
        book.setPaused(false);
        vm.stopPrank();
        vm.prank(maker);
        base.approve(address(book), type(uint256).max);

        handler = new BookHandler(book, quote, base, owner, agent, maker);
        targetContract(address(handler));
    }

    /// @dev Shows that sequences do real work (creates and fills), not only reverted calls.
    function afterInvariant() public view {
        console.log("creates", handler.ghostCreates(), "fills", handler.ghostFills());
    }

    /// @dev Deterministic pseudo-random sequences (fixed seeds) through the same handler, with every
    ///      invariant checked after every step, plus proof that real creates and fills happened.
    function test_randomSequences_keepInvariants_andDoRealWork() public {
        for (uint256 step; step < 600; step++) {
            uint256 r = uint256(keccak256(abi.encode("cg-seq", step)));
            uint256 action = r % 9;
            if (action == 0 || action == 1) handler.create(uint128(r >> 8), uint128(r >> 72), uint32(r >> 200));
            else if (action == 2 || action == 3) handler.fill(r >> 8);
            else if (action == 4) handler.cancel(r >> 8);
            else if (action == 5) handler.expire(r >> 8);
            else if (action == 6) handler.updatePolicy(uint128(r >> 8), (r >> 100) % 2 == 0);
            else if (action == 7) handler.togglePause(uint8(r >> 8));
            else handler.warp(uint32(r >> 8));
            if (step % 50 == 0) handler.deposit(r >> 16);
            invariant_budget();
            invariant_ledgerBalances();
            invariant_reservedEqualsOpenOrders_spentEqualsFills();
            invariant_ownerGotBaseForEveryFill();
        }
        console.log("creates", handler.ghostCreates(), "fills", handler.ghostFills());
        assertGt(handler.ghostCreates(), 20, "orders were created");
        assertGt(handler.ghostFills(), 5, "orders were filled");
    }

    function invariant_budget() public view {
        assertLe(book.spent() + book.reserved(), uint256(book.policy().totalCap));
    }

    function invariant_ledgerBalances() public view {
        assertEq(book.totalDeposited() - book.totalWithdrawn() - book.spent(), book.freeBalance() + book.reserved());
        assertGe(quote.balanceOf(address(book)), book.freeBalance() + book.reserved());
    }

    function invariant_reservedEqualsOpenOrders_spentEqualsFills() public view {
        uint256 open;
        uint256 n = handler.idsLength();
        for (uint256 i; i < n; i++) {
            ClauseGuardBook.Order memory o = book.getOrder(handler.ids(i));
            if (o.status == ClauseGuardBook.Status.Open) open += o.quoteAmount;
            assertTrue(o.status != ClauseGuardBook.Status.None);
        }
        assertEq(open, book.reserved());
        assertEq(book.spent(), handler.ghostSpent());
        assertEq(book.orderCount(), n);
    }

    function invariant_ownerGotBaseForEveryFill() public view {
        // Owner starts with 0 base; every fill delivers exactly the order's base amount.
        uint256 expected;
        uint256 n = handler.idsLength();
        for (uint256 i; i < n; i++) {
            ClauseGuardBook.Order memory o = book.getOrder(handler.ids(i));
            if (o.status == ClauseGuardBook.Status.Filled) expected += o.baseAmount;
        }
        assertEq(base.balanceOf(owner), expected);
    }
}

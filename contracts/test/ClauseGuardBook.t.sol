// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ClauseGuardBook} from "../src/ClauseGuardBook.sol";
import {ClauseGuardTestToken} from "../src/ClauseGuardTestToken.sol";

/// @dev Fee-on-transfer token: used only to prove deposit() refuses it.
contract FeeToken is ERC20 {
    constructor(address to) ERC20("Fee", "FEE") {
        _mint(to, 1e30);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) {
            super._update(from, address(0xFEE), value / 100);
            super._update(from, to, value - value / 100);
        } else {
            super._update(from, to, value);
        }
    }
}

abstract contract BookFixture is Test {
    address internal owner = makeAddr("owner");
    address internal agent = makeAddr("agent");
    address internal maker = makeAddr("maker");
    address internal stranger = makeAddr("stranger");

    ClauseGuardTestToken internal quote;
    ClauseGuardTestToken internal base;
    ClauseGuardBook internal book;

    uint128 internal constant Q = 50e6; // 50 quote
    uint128 internal constant B = 80e6; // 80 base -> price 0.625 <= 0.70
    bytes32 internal constant MARKET = keccak256("SYN-NIMBUS-ASTER2-2026");
    bytes32 internal constant STRAT = keccak256("strategy-v1");
    bytes32 internal constant RULE = keccak256("rule-v1");

    uint256 internal nextNonce = 1;

    function setUp() public virtual {
        vm.warp(1_765_000_000);
        quote = new ClauseGuardTestToken("ClauseGuard Test USD", "cgUSD-T", owner, 1_000e6);
        base = new ClauseGuardTestToken("ClauseGuard Test YES", "cgYES-T", maker, 1_000e6);
        book = new ClauseGuardBook(owner, IERC20(address(quote)), IERC20(address(base)));

        vm.startPrank(owner);
        quote.approve(address(book), type(uint256).max);
        book.deposit(200e6);
        book.setPolicy(_policy(120e6, 50e6));
        book.setPaused(false);
        vm.stopPrank();

        vm.prank(maker);
        base.approve(address(book), type(uint256).max);
    }

    function _policy(uint128 totalCap, uint128 perOrder) internal view returns (ClauseGuardBook.Policy memory) {
        return ClauseGuardBook.Policy({
            agent: agent,
            maker: maker,
            marketId: MARKET,
            strategyHash: STRAT,
            ruleHash: RULE,
            totalCap: totalCap,
            perOrderCap: perOrder,
            maxPriceNum: 7,
            maxPriceDen: 10,
            maxTtl: 3600
        });
    }

    function _params(uint128 q, uint128 b) internal returns (ClauseGuardBook.CreateParams memory p) {
        uint256 n = nextNonce++;
        p = ClauseGuardBook.CreateParams({
            epoch: book.epoch(),
            marketId: MARKET,
            strategyHash: STRAT,
            ruleHash: RULE,
            quoteAmount: q,
            baseAmount: b,
            expiry: uint64(block.timestamp + 1800),
            nonce: n,
            decisionId: keccak256(abi.encode("decision", n)),
            evidenceDigest: keccak256(abi.encode("evidence", n))
        });
    }

    function _create(ClauseGuardBook.CreateParams memory p) internal returns (bytes32 id) {
        vm.prank(agent);
        id = book.createOrder(p);
    }

    function _status(bytes32 id) internal view returns (ClauseGuardBook.Status) {
        return book.getOrder(id).status;
    }

    struct Snap {
        uint256 free;
        uint256 reserved;
        uint256 spent;
        uint256 orders;
        uint256 bookQuote;
    }

    function _snap() internal view returns (Snap memory s) {
        s = Snap(book.freeBalance(), book.reserved(), book.spent(), book.orderCount(), quote.balanceOf(address(book)));
    }

    function _assertSame(Snap memory a, Snap memory b) internal pure {
        assertEq(a.free, b.free, "free");
        assertEq(a.reserved, b.reserved, "reserved");
        assertEq(a.spent, b.spent, "spent");
        assertEq(a.orders, b.orders, "orders");
        assertEq(a.bookQuote, b.bookQuote, "book quote");
    }
}

contract ClauseGuardBookTest is BookFixture {
    // ---------------------------------------------------------------- happy path

    function test_FullFill_movesBothTokensAndLedger() public {
        bytes32 id = _create(_params(Q, B));
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Open));
        assertEq(book.reserved(), Q);
        assertEq(book.freeBalance(), 200e6 - Q);

        uint256 ownerBaseBefore = base.balanceOf(owner);
        uint256 makerBaseBefore = base.balanceOf(maker);
        uint256 makerQuoteBefore = quote.balanceOf(maker);
        uint256 bookQuoteBefore = quote.balanceOf(address(book));

        vm.prank(maker);
        book.fillOrder(id);

        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Filled));
        assertEq(base.balanceOf(owner) - ownerBaseBefore, B, "owner receives base");
        assertEq(makerBaseBefore - base.balanceOf(maker), B, "maker pays base");
        assertEq(quote.balanceOf(maker) - makerQuoteBefore, Q, "maker receives quote");
        assertEq(bookQuoteBefore - quote.balanceOf(address(book)), Q, "book pays quote");
        assertEq(book.reserved(), 0);
        assertEq(book.spent(), Q);
    }

    function test_InitiallyPausedAndNoPolicy() public {
        ClauseGuardBook fresh = new ClauseGuardBook(owner, IERC20(address(quote)), IERC20(address(base)));
        assertTrue(fresh.paused());
        assertEq(fresh.epoch(), 0);
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.NoPolicy.selector);
        fresh.createOrder(p);
    }

    // ---------------------------------------------------------------- recovery

    function test_Cancel_releasesReservation_thenOwnerWithdraws() public {
        bytes32 id = _create(_params(Q, B));
        vm.prank(owner);
        book.cancelOrder(id);
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Cancelled));
        assertEq(book.reserved(), 0);
        assertEq(book.freeBalance(), 200e6);

        uint256 before = quote.balanceOf(owner);
        vm.prank(owner);
        book.withdrawFreeBalance(200e6);
        assertEq(quote.balanceOf(owner) - before, 200e6);
        assertEq(book.freeBalance(), 0);
    }

    function test_Expire_anyoneCanCall_fundsStayWithOwner() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 id = _create(p);
        vm.warp(p.expiry);
        uint256 strangerBefore = quote.balanceOf(stranger);
        vm.prank(stranger);
        book.expireOrder(id);
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Expired));
        assertEq(book.reserved(), 0);
        assertEq(book.freeBalance(), 200e6);
        assertEq(quote.balanceOf(stranger), strangerBefore, "caller gets nothing");
        vm.prank(owner);
        book.withdrawFreeBalance(200e6);
        assertEq(quote.balanceOf(owner), 1_000e6);
    }

    function test_AgentAndStrangerCannotCancel() public {
        bytes32 id = _create(_params(Q, B));
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.cancelOrder(id);
        vm.prank(stranger);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.cancelOrder(id);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.cancelOrder(id);
    }

    // ---------------------------------------------------------------- budget

    function test_CumulativeCap_rejectsOrderThatFitsPerOrderCap() public {
        _create(_params(Q, B)); // 50 reserved
        _create(_params(Q, B)); // 100 reserved
        Snap memory s = _snap();
        ClauseGuardBook.CreateParams memory p = _params(30e6, 48e6); // 130 > 120
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.TotalCapExceeded.selector);
        book.createOrder(p);
        _assertSame(s, _snap());
        assertFalse(book.nonceUsed(p.nonce));
    }

    function test_CumulativeCap_countsSpentAfterFill() public {
        bytes32 a = _create(_params(Q, B));
        vm.prank(maker);
        book.fillOrder(a);
        _create(_params(Q, B)); // spent 50 + reserved 50
        ClauseGuardBook.CreateParams memory p = _params(21e6, 40e6);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.TotalCapExceeded.selector);
        book.createOrder(p);
    }

    function test_PerOrderCap() public {
        ClauseGuardBook.CreateParams memory p = _params(Q + 1, B + 2);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.PerOrderCapExceeded.selector);
        book.createOrder(p);
    }

    function test_InsufficientDeposit_rejected_noStateChange() public {
        vm.prank(owner);
        book.withdrawFreeBalance(170e6); // free = 30, cap still 120
        Snap memory s = _snap();
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.InsufficientFree.selector);
        book.createOrder(p);
        _assertSame(s, _snap());
        assertFalse(book.nonceUsed(p.nonce));
        assertEq(book.orderIdByDecision(p.decisionId), bytes32(0));
    }

    function test_ZeroAmounts_rejected_noStateChange() public {
        Snap memory s = _snap();
        ClauseGuardBook.CreateParams memory p = _params(0, B);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.ZeroAmount.selector);
        book.createOrder(p);
        p = _params(Q, 0);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.ZeroAmount.selector);
        book.createOrder(p);
        _assertSame(s, _snap());
    }

    function test_CapBelowUsage_refused_andEpochMonotonic() public {
        _create(_params(Q, B));
        uint64 e = book.epoch();
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.CapBelowUsage.selector);
        book.setPolicy(_policy(49e6, 49e6));
        assertEq(book.epoch(), e);
        vm.prank(owner);
        book.setPolicy(_policy(50e6, 50e6)); // == usage is allowed
        assertEq(book.epoch(), e + 1);
        vm.prank(owner);
        book.setPolicy(_policy(120e6, 50e6));
        assertEq(book.epoch(), e + 2);
    }

    // ---------------------------------------------------------------- versions

    function test_PolicyUpdate_blocksFillOfOlderOrder_cancelStillWorks() public {
        bytes32 id = _create(_params(Q, B));
        ClauseGuardBook.Policy memory p2 = _policy(120e6, 50e6);
        p2.ruleHash = keccak256("rule-v2");
        vm.prank(owner);
        book.setPolicy(p2);

        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.StaleEpoch.selector);
        book.fillOrder(id);

        vm.prank(owner);
        book.cancelOrder(id);
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Cancelled));
        assertEq(book.reserved(), 0);
    }

    function test_SimulatedThenPolicyChanged_contractStillRefuses() public {
        // The executor simulated these params at epoch 1; the owner changes the policy before send.
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        vm.prank(owner);
        book.setPolicy(_policy(120e6, 50e6));
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.EpochMismatch.selector);
        book.createOrder(p);
    }

    function test_SimulatedThenPaused_contractStillRefuses() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        vm.prank(owner);
        book.setPaused(true);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.Paused.selector);
        book.createOrder(p);
    }

    function test_WrongVersionHashesOrMarket_rejected() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        p.ruleHash = keccak256("rule-old");
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.VersionMismatch.selector);
        book.createOrder(p);
        p = _params(Q, B);
        p.strategyHash = keccak256("other");
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.VersionMismatch.selector);
        book.createOrder(p);
        p = _params(Q, B);
        p.marketId = keccak256("other-market");
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.VersionMismatch.selector);
        book.createOrder(p);
    }

    // ---------------------------------------------------------------- replay

    function test_Replay_nonce_decision_doubleFill_terminalReuse() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 id = _create(p);

        ClauseGuardBook.CreateParams memory sameNonce = _params(Q, B);
        sameNonce.nonce = p.nonce;
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.NonceUsed.selector);
        book.createOrder(sameNonce);

        ClauseGuardBook.CreateParams memory sameDecision = _params(Q, B);
        sameDecision.decisionId = p.decisionId;
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.DecisionUsed.selector);
        book.createOrder(sameDecision);

        vm.prank(maker);
        book.fillOrder(id);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.fillOrder(id);
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.cancelOrder(id);
        vm.warp(p.expiry + 1);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.expireOrder(id);

        // Exact resend of the same params after fill is refused too.
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.NonceUsed.selector);
        book.createOrder(p);
    }

    function test_CancelledOrderCannotBeFilledOrExpired() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 id = _create(p);
        vm.prank(owner);
        book.cancelOrder(id);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.fillOrder(id);
        vm.warp(p.expiry);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.expireOrder(id);
    }

    function test_UnknownOrderId_rejected() public {
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.NotOpen.selector);
        book.fillOrder(keccak256("nope"));
    }

    // ---------------------------------------------------------------- price / actors

    function test_BadPrice_rejected() public {
        // Just under 0.70 quote per base is allowed.
        _create(_params(Q, uint128(uint256(Q) * 10 / 7) + 1));
        ClauseGuardBook.CreateParams memory p = _params(Q, 71e6); // 50/71 = 0.704 > 0.70
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.PriceTooHigh.selector);
        book.createOrder(p);
    }

    function testFuzz_PriceCheckIsExact(uint128 q, uint128 b) public {
        q = uint128(bound(q, 1, 50e6));
        b = uint128(bound(b, 1, type(uint64).max));
        ClauseGuardBook.CreateParams memory p = _params(q, b);
        bool ok = uint256(q) * 10 <= uint256(b) * 7;
        vm.prank(agent);
        if (!ok) vm.expectRevert(ClauseGuardBook.PriceTooHigh.selector);
        book.createOrder(p);
    }

    function test_OnlyAgentCreates_onlyMakerFills() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        vm.prank(stranger);
        vm.expectRevert(ClauseGuardBook.NotAgent.selector);
        book.createOrder(p);
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.NotAgent.selector);
        book.createOrder(p);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.NotAgent.selector);
        book.createOrder(p);

        bytes32 id = _create(p);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.NotMaker.selector);
        book.fillOrder(id);
        vm.prank(stranger);
        vm.expectRevert(ClauseGuardBook.NotMaker.selector);
        book.fillOrder(id);
    }

    function test_AgentHasNoOwnerPowers() public {
        vm.startPrank(agent);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.withdrawFreeBalance(1);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.setPolicy(_policy(1_000e6, 1_000e6));
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.setPaused(false);
        vm.expectRevert(ClauseGuardBook.NotOwner.selector);
        book.deposit(1);
        vm.stopPrank();
        assertEq(quote.allowance(owner, agent), 0, "agent has no allowance over owner funds");
    }

    function test_PolicyRolesValidated() public {
        ClauseGuardBook.Policy memory p = _policy(120e6, 50e6);
        p.maker = agent;
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.BadRoles.selector);
        book.setPolicy(p);
        p = _policy(120e6, 50e6);
        p.agent = owner;
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.BadRoles.selector);
        book.setPolicy(p);
        p = _policy(120e6, 50e6);
        p.maxTtl = 8 days;
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.BadPolicy.selector);
        book.setPolicy(p);
    }

    // ---------------------------------------------------------------- atomicity

    function test_MakerInsufficientBase_revertsEverything() public {
        bytes32 id = _create(_params(Q, B));
        vm.prank(maker);
        base.transfer(stranger, 1_000e6 - B + 1); // maker keeps B - 1
        Snap memory s = _snap();
        uint256 ownerBase = base.balanceOf(owner);
        vm.prank(maker);
        vm.expectRevert();
        book.fillOrder(id);
        _assertSame(s, _snap());
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Open));
        assertEq(base.balanceOf(owner), ownerBase);
    }

    function test_MakerNoAllowance_revertsEverything() public {
        bytes32 id = _create(_params(Q, B));
        vm.prank(maker);
        base.approve(address(book), B - 1);
        Snap memory s = _snap();
        vm.prank(maker);
        vm.expectRevert();
        book.fillOrder(id);
        _assertSame(s, _snap());
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Open));
    }

    // ---------------------------------------------------------------- pause

    function test_Pause_blocksCreateAndFill_butRecoveryWorks() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 a = _create(p);
        bytes32 b = _create(_params(Q, B));
        vm.prank(owner);
        book.setPaused(true);

        ClauseGuardBook.CreateParams memory p3 = _params(10e6, 20e6);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.Paused.selector);
        book.createOrder(p3);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.Paused.selector);
        book.fillOrder(a);

        vm.prank(owner);
        book.cancelOrder(a);
        vm.warp(p.expiry);
        vm.prank(stranger);
        book.expireOrder(b);
        vm.prank(owner);
        book.withdrawFreeBalance(200e6);
        assertEq(book.freeBalance(), 0);
        assertEq(book.reserved(), 0);
    }

    // ---------------------------------------------------------------- time

    function test_ExpiryBoundaries() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        p.expiry = uint64(block.timestamp + 3600); // == maxTtl allowed
        bytes32 id = _create(p);

        ClauseGuardBook.CreateParams memory tooLong = _params(Q, B);
        tooLong.expiry = uint64(block.timestamp + 3601);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.BadExpiry.selector);
        book.createOrder(tooLong);

        ClauseGuardBook.CreateParams memory past = _params(Q, B);
        past.expiry = uint64(block.timestamp);
        vm.prank(agent);
        vm.expectRevert(ClauseGuardBook.BadExpiry.selector);
        book.createOrder(past);

        vm.warp(p.expiry - 1);
        vm.expectRevert(ClauseGuardBook.NotExpiredYet.selector);
        book.expireOrder(id);

        vm.warp(p.expiry);
        vm.prank(maker);
        vm.expectRevert(ClauseGuardBook.OrderExpiredAt.selector);
        book.fillOrder(id);
        book.expireOrder(id);
    }

    function test_FillJustBeforeExpiry() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 id = _create(p);
        vm.warp(p.expiry - 1);
        vm.prank(maker);
        book.fillOrder(id);
        assertEq(uint8(_status(id)), uint8(ClauseGuardBook.Status.Filled));
    }

    // ---------------------------------------------------------------- balances

    function test_DirectTransfer_isNotCountedAsDeposit() public {
        vm.prank(owner);
        quote.transfer(address(book), 7e6);
        assertEq(book.freeBalance(), 200e6);
        assertEq(book.untrackedQuote(), 7e6);
        vm.prank(owner);
        vm.expectRevert(ClauseGuardBook.InsufficientFree.selector);
        book.withdrawFreeBalance(200e6 + 1);
    }

    function test_FeeOnTransferDeposit_refused() public {
        FeeToken fee = new FeeToken(owner);
        ClauseGuardBook b2 = new ClauseGuardBook(owner, IERC20(address(fee)), IERC20(address(base)));
        vm.startPrank(owner);
        fee.approve(address(b2), type(uint256).max);
        vm.expectRevert(ClauseGuardBook.UnexpectedTransferAmount.selector);
        b2.deposit(100e6);
        vm.stopPrank();
    }

    function test_OrderIdBindsChainContractAndParams() public {
        ClauseGuardBook.CreateParams memory p = _params(Q, B);
        bytes32 id1 = book.computeOrderId(p);
        p.evidenceDigest = keccak256("different evidence");
        assertTrue(book.computeOrderId(p) != id1);
        vm.chainId(296);
        p.evidenceDigest = keccak256(abi.encode("evidence", p.nonce));
        assertTrue(book.computeOrderId(p) != id1, "chain id bound");
    }
}

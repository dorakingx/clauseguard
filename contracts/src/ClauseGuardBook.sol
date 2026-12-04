// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ClauseGuardBook
/// @notice Guard + budget ledger + escrow + order state for ONE owner, ONE fixed token pair,
///         ONE agent and ONE registered maker. Fully funded, all-or-nothing limit orders.
/// @dev Not upgradeable. No arbitrary calls, no delegatecall, no arbitrary recipient or router,
///      no allowance over the owner's wallet. Unsupported: fee-on-transfer / rebasing tokens.
///
///      Units: quote and base amounts are raw token units (both tokens use the same decimals).
///      Price limit: the order pays at most `maxPriceNum / maxPriceDen` quote per base, checked
///      exactly by cross-multiplication in uint256 (no division, so no rounding):
///          quoteAmount * maxPriceDen <= baseAmount * maxPriceNum
///
///      Ledger (quote token held by this contract on behalf of the owner):
///          freeBalance  — deposited and not reserved (owner may withdraw)
///          reserved     — locked by Open orders
///          spent        — paid to the maker by filled orders (cumulative, never reset)
///      Invariants: spent + reserved <= totalCap;
///                  totalDeposited - totalWithdrawn - spent == freeBalance + reserved;
///                  quoteToken.balanceOf(this) >= freeBalance + reserved.
contract ClauseGuardBook is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status {
        None,
        Open,
        Filled,
        Cancelled,
        Expired
    }

    struct Policy {
        address agent;
        address maker;
        bytes32 marketId;
        bytes32 strategyHash;
        bytes32 ruleHash;
        uint128 totalCap;
        uint128 perOrderCap;
        uint128 maxPriceNum;
        uint128 maxPriceDen;
        uint64 maxTtl;
    }

    struct CreateParams {
        uint64 epoch;
        bytes32 marketId;
        bytes32 strategyHash;
        bytes32 ruleHash;
        uint128 quoteAmount;
        uint128 baseAmount;
        uint64 expiry;
        uint256 nonce;
        bytes32 decisionId;
        bytes32 evidenceDigest;
    }

    struct Order {
        Status status;
        uint64 epoch;
        uint64 expiry;
        uint128 quoteAmount;
        uint128 baseAmount;
        uint256 nonce;
        bytes32 decisionId;
        bytes32 evidenceDigest;
    }

    uint64 public constant MAX_TTL_LIMIT = 7 days;

    address public immutable owner;
    IERC20 public immutable quoteToken;
    IERC20 public immutable baseToken;

    Policy internal _policy;
    /// @notice 0 = no policy yet. Every policy change increments it; old epochs are never reused.
    uint64 public epoch;
    /// @notice Execution starts disabled. The owner unpauses after reviewing the policy.
    bool public paused = true;

    uint256 public freeBalance;
    uint256 public reserved;
    uint256 public spent;
    uint256 public totalDeposited;
    uint256 public totalWithdrawn;
    uint256 public orderCount;

    mapping(bytes32 => Order) internal _orders;
    mapping(uint256 => bool) public nonceUsed;
    mapping(bytes32 => bytes32) public orderIdByDecision;

    event Deposited(address indexed owner, uint256 amount);
    event Withdrawn(address indexed owner, uint256 amount);
    event PausedSet(bool paused);
    event PolicySet(
        uint64 indexed epoch,
        address agent,
        address maker,
        bytes32 marketId,
        bytes32 strategyHash,
        bytes32 ruleHash,
        uint128 totalCap,
        uint128 perOrderCap,
        uint128 maxPriceNum,
        uint128 maxPriceDen,
        uint64 maxTtl
    );
    event OrderCreated(
        bytes32 indexed orderId,
        uint64 indexed epoch,
        uint256 nonce,
        bytes32 indexed decisionId,
        bytes32 evidenceDigest,
        uint128 quoteAmount,
        uint128 baseAmount,
        uint64 expiry
    );
    event OrderFilled(bytes32 indexed orderId, address indexed maker, uint128 quoteAmount, uint128 baseAmount);
    event OrderCancelled(bytes32 indexed orderId);
    event OrderExpired(bytes32 indexed orderId, address indexed caller);

    error NotOwner();
    error NotAgent();
    error NotMaker();
    error Paused();
    error NoPolicy();
    error ZeroAddress();
    error BadRoles();
    error BadPolicy();
    error CapBelowUsage();
    error EpochMismatch();
    error VersionMismatch();
    error ZeroAmount();
    error ZeroDecision();
    error NonceUsed();
    error DecisionUsed();
    error PerOrderCapExceeded();
    error TotalCapExceeded();
    error InsufficientFree();
    error PriceTooHigh();
    error BadExpiry();
    error NotOpen();
    error StaleEpoch();
    error OrderExpiredAt();
    error NotExpiredYet();
    error UnexpectedTransferAmount();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address owner_, IERC20 quoteToken_, IERC20 baseToken_) {
        if (owner_ == address(0) || address(quoteToken_) == address(0) || address(baseToken_) == address(0)) {
            revert ZeroAddress();
        }
        if (address(quoteToken_) == address(baseToken_)) revert BadPolicy();
        owner = owner_;
        quoteToken = quoteToken_;
        baseToken = baseToken_;
    }

    // ------------------------------------------------------------------ owner

    /// @notice Move `amount` quote from the owner's wallet into the free balance.
    function deposit(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 before = quoteToken.balanceOf(address(this));
        quoteToken.safeTransferFrom(msg.sender, address(this), amount);
        // Reject tokens that deliver a different amount (fee-on-transfer etc. are unsupported).
        if (quoteToken.balanceOf(address(this)) - before != amount) revert UnexpectedTransferAmount();
        freeBalance += amount;
        totalDeposited += amount;
        emit Deposited(msg.sender, amount);
    }

    /// @notice Withdraw unreserved quote back to the owner. Works while paused.
    function withdrawFreeBalance(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert ZeroAmount();
        if (amount > freeBalance) revert InsufficientFree();
        freeBalance -= amount;
        totalWithdrawn += amount;
        quoteToken.safeTransfer(owner, amount);
        emit Withdrawn(owner, amount);
    }

    /// @notice Replace the policy. Always starts a new epoch: Open orders of older epochs can no
    ///         longer be filled (the owner can still cancel them). Spent, nonces and used decision
    ///         ids are never reset. A cap below what is already spent or reserved is refused.
    function setPolicy(Policy calldata p) external onlyOwner {
        if (p.agent == address(0) || p.maker == address(0)) revert ZeroAddress();
        if (p.agent == p.maker || p.agent == owner || p.maker == owner) revert BadRoles();
        if (
            p.perOrderCap == 0 || p.perOrderCap > p.totalCap || p.maxPriceNum == 0 || p.maxPriceDen == 0
                || p.maxTtl == 0 || p.maxTtl > MAX_TTL_LIMIT || p.marketId == bytes32(0) || p.strategyHash == bytes32(0)
                || p.ruleHash == bytes32(0)
        ) revert BadPolicy();
        if (uint256(p.totalCap) < spent + reserved) revert CapBelowUsage();
        _policy = p;
        epoch += 1;
        emit PolicySet(
            epoch,
            p.agent,
            p.maker,
            p.marketId,
            p.strategyHash,
            p.ruleHash,
            p.totalCap,
            p.perOrderCap,
            p.maxPriceNum,
            p.maxPriceDen,
            p.maxTtl
        );
    }

    /// @notice Pause stops create and fill only. Cancel, expire and withdraw keep working.
    function setPaused(bool paused_) external onlyOwner {
        paused = paused_;
        emit PausedSet(paused_);
    }

    /// @notice Owner cancels an Open order of any epoch and releases its reservation.
    function cancelOrder(bytes32 orderId) external onlyOwner nonReentrant {
        Order storage o = _orders[orderId];
        if (o.status != Status.Open) revert NotOpen();
        o.status = Status.Cancelled;
        _release(o.quoteAmount);
        emit OrderCancelled(orderId);
    }

    // ------------------------------------------------------------------ anyone

    /// @notice After expiry anyone may mark an Open order Expired. The reservation goes back to the
    ///         owner's free balance inside this contract; the caller receives nothing.
    function expireOrder(bytes32 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        if (o.status != Status.Open) revert NotOpen();
        if (block.timestamp < o.expiry) revert NotExpiredYet();
        o.status = Status.Expired;
        _release(o.quoteAmount);
        emit OrderExpired(orderId, msg.sender);
    }

    // ------------------------------------------------------------------ agent

    function createOrder(CreateParams calldata p) external nonReentrant returns (bytes32 orderId) {
        Policy memory pol = _policy;
        if (epoch == 0) revert NoPolicy();
        if (msg.sender != pol.agent) revert NotAgent();
        if (paused) revert Paused();
        if (p.epoch != epoch) revert EpochMismatch();
        if (p.marketId != pol.marketId || p.strategyHash != pol.strategyHash || p.ruleHash != pol.ruleHash) {
            revert VersionMismatch();
        }
        if (p.quoteAmount == 0 || p.baseAmount == 0) revert ZeroAmount();
        if (p.decisionId == bytes32(0)) revert ZeroDecision();
        if (nonceUsed[p.nonce]) revert NonceUsed();
        if (orderIdByDecision[p.decisionId] != bytes32(0)) revert DecisionUsed();
        if (p.quoteAmount > pol.perOrderCap) revert PerOrderCapExceeded();
        if (spent + reserved + uint256(p.quoteAmount) > uint256(pol.totalCap)) revert TotalCapExceeded();
        if (uint256(p.quoteAmount) > freeBalance) revert InsufficientFree();
        if (uint256(p.quoteAmount) * uint256(pol.maxPriceDen) > uint256(p.baseAmount) * uint256(pol.maxPriceNum)) {
            revert PriceTooHigh();
        }
        if (p.expiry <= block.timestamp || uint256(p.expiry) > block.timestamp + uint256(pol.maxTtl)) {
            revert BadExpiry();
        }

        orderId = computeOrderId(p);
        // nonce and decisionId are unique, so orderId cannot collide with an existing order.
        nonceUsed[p.nonce] = true;
        orderIdByDecision[p.decisionId] = orderId;
        _orders[orderId] = Order({
            status: Status.Open,
            epoch: p.epoch,
            expiry: p.expiry,
            quoteAmount: p.quoteAmount,
            baseAmount: p.baseAmount,
            nonce: p.nonce,
            decisionId: p.decisionId,
            evidenceDigest: p.evidenceDigest
        });
        freeBalance -= p.quoteAmount;
        reserved += p.quoteAmount;
        orderCount += 1;
        emit OrderCreated(
            orderId, p.epoch, p.nonce, p.decisionId, p.evidenceDigest, p.quoteAmount, p.baseAmount, p.expiry
        );
    }

    // ------------------------------------------------------------------ maker

    /// @notice The registered maker fills the whole order: base goes from the maker to the owner and
    ///         the reserved quote goes to the maker, atomically. Any transfer failure reverts everything.
    function fillOrder(bytes32 orderId) external nonReentrant {
        if (msg.sender != _policy.maker) revert NotMaker();
        if (paused) revert Paused();
        Order storage o = _orders[orderId];
        if (o.status != Status.Open) revert NotOpen();
        if (o.epoch != epoch) revert StaleEpoch();
        if (block.timestamp >= o.expiry) revert OrderExpiredAt();

        o.status = Status.Filled;
        uint128 q = o.quoteAmount;
        reserved -= q;
        spent += q;

        baseToken.safeTransferFrom(msg.sender, owner, o.baseAmount);
        quoteToken.safeTransfer(msg.sender, q);
        emit OrderFilled(orderId, msg.sender, q, o.baseAmount);
    }

    // ------------------------------------------------------------------ views

    function policy() external view returns (Policy memory) {
        return _policy;
    }

    function getOrder(bytes32 orderId) external view returns (Order memory) {
        return _orders[orderId];
    }

    /// @notice Quote held by the contract beyond the ledger (e.g. direct third-party transfers).
    ///         It is NOT counted as an owner deposit or as spending.
    function untrackedQuote() external view returns (uint256) {
        return quoteToken.balanceOf(address(this)) - freeBalance - reserved;
    }

    function computeOrderId(CreateParams calldata p) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                block.chainid,
                address(this),
                p.epoch,
                p.marketId,
                p.strategyHash,
                p.ruleHash,
                p.quoteAmount,
                p.baseAmount,
                p.expiry,
                p.nonce,
                p.decisionId,
                p.evidenceDigest
            )
        );
    }

    function _release(uint128 q) internal {
        reserved -= q;
        freeBalance += q;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IERC20.sol";

/// @title AevumPay — stablecoin payment links with automatic splits & spend caps
/// @notice Built for the Aevum Builder Challenge #1 (QDay) on the Aevum testnet.
///         A creator makes a payment link with a fixed tUSD8 amount and up to 10
///         split recipients (basis points). When a payer pays, the contract pulls
///         the tokens via `transferFrom` and distributes the split atomically in
///         the same transaction — funds never sit in the contract.
/// @dev Security notes:
///      - Checks-effects-interactions: `totalReceived` is updated before any
///        external token transfer.
///      - A minimal reentrancy guard protects `pay`.
///      - No free-withdraw function exists; money only flows payer -> recipients.
///      - Only a link's creator can revoke it or change its spend cap.
///      - Split rounding dust goes to the first recipient so shares always sum
///        exactly to the paid amount.
contract AevumPay {
    struct Recipient {
        address wallet;
        uint16 bps; // basis points: 10000 = 100%
    }

    struct PaymentLink {
        address creator;
        string title;
        uint256 amount; // fixed amount per payment (token base units)
        uint256 spendCap; // max total receivable; 0 = unlimited
        uint256 totalReceived;
        bool active;
        Recipient[] recipients;
    }

    uint16 public constant MAX_BPS = 10000;
    uint256 public constant MAX_RECIPIENTS = 10;

    /// @notice The ERC-20 token used for payments (tUSD8 on Aevum testnet).
    IERC20 public immutable token;

    PaymentLink[] public links;
    mapping(address => uint256[]) private _linksByCreator;

    // Minimal reentrancy guard (1 = not entered, 2 = entered).
    uint256 private _guardStatus = 1;

    event LinkCreated(uint256 indexed linkId, address indexed creator, uint256 amount, uint256 spendCap);
    event PaymentReceived(uint256 indexed linkId, address indexed payer, uint256 amount, uint256 totalReceived);
    event LinkRevoked(uint256 indexed linkId);
    event SpendCapUpdated(uint256 indexed linkId, uint256 newCap);

    modifier nonReentrant() {
        require(_guardStatus == 1, "Reentrant call");
        _guardStatus = 2;
        _;
        _guardStatus = 1;
    }

    /// @param tokenAddress Address of the payment token (tUSD8). Injected at deploy
    ///        time so the same contract works on any network.
    constructor(address tokenAddress) {
        require(tokenAddress != address(0), "Invalid token address");
        token = IERC20(tokenAddress);
    }

    // ---------------------------------------------------------------------
    // Link creation
    // ---------------------------------------------------------------------

    /// @notice Create a payment link.
    /// @param title Human-readable title, e.g. "Logo design payment".
    /// @param amount Fixed amount per payment, in token base units. Must be > 0.
    /// @param recipients Wallet addresses receiving the split (1-10).
    /// @param bps Share per recipient in basis points; must sum to exactly 10000.
    /// @param spendCap Max total this link may receive; 0 = unlimited.
    /// @return linkId The id of the new link (also emitted in LinkCreated).
    function createLink(
        string calldata title,
        uint256 amount,
        address[] calldata recipients,
        uint16[] calldata bps,
        uint256 spendCap
    ) external returns (uint256 linkId) {
        require(amount > 0, "Amount must be greater than zero");
        require(recipients.length == bps.length, "Recipients and bps length mismatch");
        require(
            recipients.length >= 1 && recipients.length <= MAX_RECIPIENTS,
            "Recipients must be between 1 and 10"
        );

        uint256 totalBps = 0;
        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient address");
            require(bps[i] > 0, "Bps must be greater than zero");
            totalBps += bps[i];
        }
        require(totalBps == MAX_BPS, "Total bps must equal 10000");

        linkId = links.length;
        PaymentLink storage link = links.push();
        link.creator = msg.sender;
        link.title = title;
        link.amount = amount;
        link.spendCap = spendCap;
        link.totalReceived = 0;
        link.active = true;
        for (uint256 i = 0; i < recipients.length; i++) {
            link.recipients.push(Recipient({wallet: recipients[i], bps: bps[i]}));
        }

        _linksByCreator[msg.sender].push(linkId);

        emit LinkCreated(linkId, msg.sender, amount, spendCap);
    }

    // ---------------------------------------------------------------------
    // Payment
    // ---------------------------------------------------------------------

    /// @notice Pay a payment link. The payer must first `approve` this contract
    ///         for at least the link amount on the token contract.
    /// @dev Flow: checks (active + cap) -> effects (totalReceived) -> interactions
    ///      (transferFrom in, then one transfer per recipient). Rounding dust is
    ///      added to the first recipient's share.
    function pay(uint256 linkId) external nonReentrant {
        require(linkId < links.length, "Link does not exist");
        PaymentLink storage link = links[linkId];

        // --- Checks ---
        require(link.active, "Link inactive");
        if (link.spendCap != 0) {
            require(link.totalReceived + link.amount <= link.spendCap, "Spend cap exceeded");
        }

        // --- Effects ---
        link.totalReceived += link.amount;

        // --- Interactions ---
        require(
            token.transferFrom(msg.sender, address(this), link.amount),
            "Token transfer failed"
        );

        uint256 recipientCount = link.recipients.length;
        uint256[] memory shares = new uint256[](recipientCount);
        uint256 distributed = 0;
        for (uint256 i = 0; i < recipientCount; i++) {
            shares[i] = (link.amount * link.recipients[i].bps) / MAX_BPS;
            distributed += shares[i];
        }
        // Rounding dust -> first recipient, so shares sum exactly to `amount`.
        shares[0] += link.amount - distributed;

        for (uint256 i = 0; i < recipientCount; i++) {
            if (shares[i] > 0) {
                require(token.transfer(link.recipients[i].wallet, shares[i]), "Token transfer failed");
            }
        }

        emit PaymentReceived(linkId, msg.sender, link.amount, link.totalReceived);
    }

    // ---------------------------------------------------------------------
    // Creator controls
    // ---------------------------------------------------------------------

    /// @notice Deactivate a link. Only the creator can revoke; a revoked link
    ///         can no longer be paid.
    function revokeLink(uint256 linkId) external {
        require(linkId < links.length, "Link does not exist");
        PaymentLink storage link = links[linkId];
        require(msg.sender == link.creator, "Only creator can revoke");
        require(link.active, "Link already inactive");

        link.active = false;
        emit LinkRevoked(linkId);
    }

    /// @notice Change a link's spend cap (0 = unlimited). Only the creator.
    function setSpendCap(uint256 linkId, uint256 newCap) external {
        require(linkId < links.length, "Link does not exist");
        PaymentLink storage link = links[linkId];
        require(msg.sender == link.creator, "Only creator can set spend cap");

        link.spendCap = newCap;
        emit SpendCapUpdated(linkId, newCap);
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    /// @notice Read a link's full details, including its recipient split.
    function getLink(
        uint256 linkId
    )
        external
        view
        returns (
            address creator,
            string memory title,
            uint256 amount,
            uint256 spendCap,
            uint256 totalReceived,
            bool active,
            Recipient[] memory recipients
        )
    {
        require(linkId < links.length, "Link does not exist");
        PaymentLink storage link = links[linkId];
        return (
            link.creator,
            link.title,
            link.amount,
            link.spendCap,
            link.totalReceived,
            link.active,
            link.recipients
        );
    }

    /// @notice All link ids created by `creator`, in creation order.
    function getLinksByCreator(address creator) external view returns (uint256[] memory) {
        return _linksByCreator[creator];
    }

    /// @notice Total number of links ever created.
    function totalLinks() external view returns (uint256) {
        return links.length;
    }
}

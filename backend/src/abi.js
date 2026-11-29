/**
 * abi.js — Minimal ABI of AevumPay.sol (per ARCHITECTURE.md §5).
 * Only the events + getters the indexer needs. Keep in sync with the
 * contract once Fase 2 (contracts/AevumPay.sol) lands.
 */
const AEVUMPAY_ABI = [
  "event LinkCreated(uint256 indexed linkId, address indexed creator, uint256 amount, uint256 spendCap)",
  "event PaymentReceived(uint256 indexed linkId, address indexed payer, uint256 amount, uint256 totalReceived)",
  "event LinkRevoked(uint256 indexed linkId)",
  "event SpendCapUpdated(uint256 indexed linkId, uint256 newCap)",
  // getLink returns the PaymentLink struct:
  // (creator, title, amount, spendCap, totalReceived, active, recipients[(wallet, bps)])
  {
    type: "function",
    name: "getLink",
    stateMutability: "view",
    inputs: [{ name: "linkId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "creator", type: "address" },
          { name: "title", type: "string" },
          { name: "amount", type: "uint256" },
          { name: "spendCap", type: "uint256" },
          { name: "totalReceived", type: "uint256" },
          { name: "active", type: "bool" },
          {
            name: "recipients",
            type: "tuple[]",
            components: [
              { name: "wallet", type: "address" },
              { name: "bps", type: "uint16" },
            ],
          },
        ],
      },
    ],
  },
];

module.exports = { AEVUMPAY_ABI };

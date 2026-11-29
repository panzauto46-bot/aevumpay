/* AevumPay — ABI frontend (dari contracts/artifacts/contracts/AevumPay.sol/AevumPay.json)
   + ABI ERC20 minimal untuk tUSD8. */
window.AEVUMPAY_ABI = [
  "event LinkCreated(uint256 indexed linkId, address indexed creator, uint256 amount, uint256 spendCap)",
  "event PaymentReceived(uint256 indexed linkId, address indexed payer, uint256 amount, uint256 totalReceived)",
  "event LinkRevoked(uint256 indexed linkId)",
  "event SpendCapUpdated(uint256 indexed linkId, uint256 newCap)",
  "function createLink(string title, uint256 amount, address[] recipients, uint16[] bps, uint256 spendCap) returns (uint256)",
  "function pay(uint256 linkId)",
  "function revokeLink(uint256 linkId)",
  "function setSpendCap(uint256 linkId, uint256 newCap)",
  "function totalLinks() view returns (uint256)",
  "function getLinksByCreator(address creator) view returns (uint256[])",
  {
    type: "function", name: "getLink", stateMutability: "view",
    inputs: [{ name: "linkId", type: "uint256" }],
    outputs: [
      { name: "creator", type: "address" }, { name: "title", type: "string" },
      { name: "amount", type: "uint256" }, { name: "spendCap", type: "uint256" },
      { name: "totalReceived", type: "uint256" }, { name: "active", type: "bool" },
      { name: "recipients", type: "tuple[]", components: [{ name: "wallet", type: "address" }, { name: "bps", type: "uint16" }] },
    ],
  },
];
window.ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

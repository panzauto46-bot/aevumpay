/* AevumPay — mock data (reference-faithful UI, AevumPay content) */
window.AEVUMPAY_DATA = {
  user: { name: "Pandu Dargah", handle: "@pandudargah", initials: "PD" },
  balance: 7854.43,
  spending: 1385,

  /* payment links shown as digital cards */
  links: [
    {
      id: "lnk-7642", last4: "7642", color: "yellow",
      title: "Logo design — final payment",
      amount: 100, spendCap: 500, totalReceived: 300, payments: 3,
      active: true, frozen: false, created: "24 Nov 2026",
      recipients: [
        { name: "You (Pandu)", address: "0x7a3F…3f9c", pct: 70 },
        { name: "Rani", address: "0x4bC1…9d02", pct: 30 },
      ],
    },
    {
      id: "lnk-5123", last4: "5123", color: "teal",
      title: "Team project — milestone 2",
      amount: 450, spendCap: 0, totalReceived: 900, payments: 2,
      active: true, frozen: false, created: "18 Nov 2026",
      recipients: [
        { name: "You (Pandu)", address: "0x7a3F…3f9c", pct: 50 },
        { name: "Bima", address: "0x9eD4…77a1", pct: 30 },
        { name: "Sari", address: "0x1fA8…c3e5", pct: 20 },
      ],
    },
    {
      id: "lnk-3413", last4: "3413", color: "blue",
      title: "Coffee shop pre-order",
      amount: 25, spendCap: 250, totalReceived: 250, payments: 10,
      active: false, frozen: true, created: "9 Nov 2026",
      recipients: [
        { name: "Kedai Kopi Senja", address: "0x6cB2…48f0", pct: 100 },
      ],
    },
  ],

  contacts: [
    { name: "Rani", handle: "@ranidesign", address: "0x4bC1…9d02", color: "#F472B6" },
    { name: "Bima", handle: "@bimacodes", address: "0x9eD4…77a1", color: "#4CC3E6" },
    { name: "Sari", handle: "@sariqa", address: "0x1fA8…c3e5", color: "#A3E635" },
    { name: "Dimas", handle: "@dimasbuilds", address: "0x8cE7…1a54", color: "#F5B544" },
    { name: "Putri", handle: "@putriart", address: "0x2dF9…6b80", color: "#8B7CF6" },
    { name: "Andi", handle: "@andiweb3", address: "0x5aB3…e217", color: "#2FD6A3" },
  ],

  accounts: [
    { name: "Rani Amelia", bank: "Aevum 9d02", color: "#F472B6", dot: "#25DDB8" },
    { name: "Bima Prasetyo", bank: "MetaMask 77a1", color: "#4CC3E6", dot: "#F7D117" },
    { name: "Sari Wulandari", bank: "Aevum c3e5", color: "#A3E635", dot: "#2FA3EC" },
    { name: "Dimas Aditya", bank: "Trust 1a54", color: "#F5B544", dot: "#25DDB8" },
  ],

  /* notifikasi demo (diganti data backend bila wallet terhubung) */
  notifications: [
    { id: "demo-1", linkId: "1", payer: "0x8ce7000000000000000000000000000000001a54", amount: "70.0", txHash: null, message: "Logo design — final payment · bagianmu 70%", isRead: false, createdAt: "2026-11-28 09:12:00" },
    { id: "demo-2", linkId: "2", payer: "0x2df9000000000000000000000000000000006b80", amount: "225.0", txHash: null, message: "Team project — milestone 2 · bagianmu 50%", isRead: false, createdAt: "2026-11-27 15:40:00" },
  ],

  transactions: [
    { name: "Apple Store", amount: -60, icon: "A", bg: "#111113", dot: "#25DDB8", when: "Today" },
    { name: "Threads Ads", amount: -300, icon: "@", bg: "#111113", dot: "#F7D117", when: "Today" },
    { name: "Logo design — final payment", amount: 2000, icon: "L", bg: "#8B7CF6", dot: "#2FA3EC", when: "Yesterday" },
    { name: "Exoplan", amount: -20, icon: "31", bg: "#3E4A2E", dot: "#25DDB8", when: "Yesterday" },
    { name: "Team project — milestone 2", amount: 450, icon: "T", bg: "#25DDB8", dot: "#F7D117", when: "27 Nov" },
    { name: "Coffee shop pre-order", amount: -140, icon: "C", bg: "#F59E0B", dot: "#25DDB8", when: "26 Nov" },
  ],
};

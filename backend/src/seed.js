/**
 * seed.js — Demo data for POST /api/dev/seed (development only).
 * Mirrors frontend-v2/js/mock-data.js so the UI demo and API demo line up.
 * Deterministic fake tx hashes; wipes previous demo rows first (idempotent).
 */
const crypto = require("crypto");
const { ethers } = require("ethers");
const store = require("./db");

const DECIMALS = Number(process.env.TOKEN_DECIMALS || 6);
const wei = (n) => ethers.parseUnits(String(n), DECIMALS).toString();
const fakeTx = (label) => "0x" + crypto.createHash("sha256").update("aevumpay-demo-" + label).digest("hex");

// Full-length demo addresses built from the truncated ones in frontend mock data.
const pad = (head, tail) => (head + "0".repeat(40 - head.length - tail.length) + tail).toLowerCase();
const ADDR = {
  pandu: "0x" + pad("7a3f", "3f9c"),
  rani: "0x" + pad("4bc1", "9d02"),
  bima: "0x" + pad("9ed4", "77a1"),
  sari: "0x" + pad("1fa8", "c3e5"),
  kedai: "0x" + pad("6cb2", "48f0"),
  dimas: "0x" + pad("8ce7", "1a54"),
  putri: "0x" + pad("2df9", "6b80"),
  andi: "0x" + pad("5ab3", "e217"),
};

function seedDemo() {
  const { db } = store;

  // Wipe demo rows (ids 1..3) so re-seeding is idempotent.
  const wipe = db.transaction(() => {
    db.prepare("DELETE FROM notifications WHERE link_id IN ('1','2','3')").run();
    db.prepare("DELETE FROM payments WHERE link_id IN ('1','2','3')").run();
    db.prepare("DELETE FROM link_recipients WHERE link_id IN ('1','2','3')").run();
    db.prepare("DELETE FROM links WHERE id IN ('1','2','3')").run();
  });
  wipe();

  // Subscriptions: Pandu + Rani get notifications.
  const sub = db.prepare("INSERT OR IGNORE INTO subscriptions(address) VALUES(?)");
  sub.run(ADDR.pandu);
  sub.run(ADDR.rani);

  // Link 1 — Logo design, 100 tUSD8, cap 500, split Pandu 70% / Rani 30%
  store.upsertLink({
    id: "1",
    creator: ADDR.pandu,
    title: "Logo design — final payment",
    amount: wei(100),
    spendCap: wei(500),
    totalReceived: wei(300),
    active: true,
    txHash: fakeTx("link-1-create"),
    blockNumber: 1001,
    recipients: [
      { address: ADDR.pandu, bps: 7000 },
      { address: ADDR.rani, bps: 3000 },
    ],
  });

  // Link 2 — Team project milestone 2, 450 tUSD8, no cap, split 50/30/20
  store.upsertLink({
    id: "2",
    creator: ADDR.pandu,
    title: "Team project — milestone 2",
    amount: wei(450),
    spendCap: wei(0),
    totalReceived: wei(900),
    active: true,
    txHash: fakeTx("link-2-create"),
    blockNumber: 1002,
    recipients: [
      { address: ADDR.pandu, bps: 5000 },
      { address: ADDR.bima, bps: 3000 },
      { address: ADDR.sari, bps: 2000 },
    ],
  });

  // Link 3 — Coffee shop pre-order, 25 tUSD8, cap 250 reached + revoked
  store.upsertLink({
    id: "3",
    creator: ADDR.kedai,
    title: "Coffee shop pre-order",
    amount: wei(25),
    spendCap: wei(250),
    totalReceived: wei(250),
    active: false,
    txHash: fakeTx("link-3-create"),
    blockNumber: 1003,
    recipients: [{ address: ADDR.kedai, bps: 10000 }],
  });

  const pay = (linkId, payer, amount, label, block) =>
    store.recordPayment({
      linkId,
      payer,
      amount: wei(amount),
      txHash: fakeTx(label),
      blockNumber: block,
      logIndex: 0,
    });

  // Link 1: 3 payments of 100 (matches mock totalReceived 300)
  pay("1", ADDR.dimas, 100, "link-1-pay-1", 1010);
  pay("1", ADDR.putri, 100, "link-1-pay-2", 1011);
  pay("1", ADDR.andi, 100, "link-1-pay-3", 1012);

  // Link 2: 2 payments of 450 (matches mock totalReceived 900)
  pay("2", ADDR.dimas, 450, "link-2-pay-1", 1020);
  pay("2", ADDR.putri, 450, "link-2-pay-2", 1021);

  // Link 3: 10 payments of 25 (matches mock totalReceived 250 = cap)
  for (let i = 1; i <= 10; i++) {
    pay("3", i % 2 ? ADDR.andi : ADDR.putri, 25, `link-3-pay-${i}`, 1030 + i);
  }

  const counts = {
    links: db.prepare("SELECT COUNT(*) c FROM links").get().c,
    payments: db.prepare("SELECT COUNT(*) c FROM payments").get().c,
    subscriptions: db.prepare("SELECT COUNT(*) c FROM subscriptions").get().c,
    notifications: db.prepare("SELECT COUNT(*) c FROM notifications").get().c,
  };

  return { addresses: ADDR, counts };
}

module.exports = { seedDemo, ADDR };

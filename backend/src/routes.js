/**
 * routes.js — REST API for the AevumPay indexer/cache backend.
 * All data served here mirrors on-chain state; the chain is authoritative.
 * Amounts are returned both as wei strings (amountWei) and human units (amount).
 */
const express = require("express");
const { ethers } = require("ethers");
const store = require("./db");
const { indexerState } = require("./indexer");
const { seedDemo } = require("./seed");

const DECIMALS = Number(process.env.TOKEN_DECIMALS || 6);
const fmt = (wei) => ethers.formatUnits(BigInt(String(wei || "0")), DECIMALS);

const router = express.Router();

function linkToJson(row) {
  if (!row) return null;
  const recipients = store.getRecipients(row.id).map((r) => ({
    address: r.address,
    bps: r.bps,
    percent: r.bps / 100,
  }));
  const paymentCount = store.db
    .prepare("SELECT COUNT(*) c FROM payments WHERE link_id = ?")
    .get(row.id).c;
  return {
    id: row.id,
    creator: row.creator,
    title: row.title,
    amount: fmt(row.amount),
    amountWei: row.amount,
    spendCap: fmt(row.spend_cap),
    spendCapWei: row.spend_cap,
    totalReceived: fmt(row.total_received),
    totalReceivedWei: row.total_received,
    active: row.active === 1,
    paymentCount,
    recipients,
    txHash: row.tx_hash,
    blockNumber: row.block_number,
    createdAt: row.created_at,
  };
}

function paymentToJson(row) {
  return {
    id: row.id,
    linkId: row.link_id,
    linkTitle: row.link_title ?? undefined,
    payer: row.payer,
    amount: fmt(row.amount),
    amountWei: row.amount,
    txHash: row.tx_hash,
    blockNumber: row.block_number,
    createdAt: row.created_at,
  };
}

const validAddress = (a) => typeof a === "string" && ethers.isAddress(a);

/* GET /api/health */
router.get("/health", (req, res) => {
  const counts = {
    links: store.db.prepare("SELECT COUNT(*) c FROM links").get().c,
    payments: store.db.prepare("SELECT COUNT(*) c FROM payments").get().c,
    subscriptions: store.db.prepare("SELECT COUNT(*) c FROM subscriptions").get().c,
    notifications: store.db.prepare("SELECT COUNT(*) c FROM notifications").get().c,
  };
  res.json({
    status: "ok",
    service: "aevumpay-backend",
    uptimeSec: Math.round(process.uptime()),
    indexer: {
      enabled: indexerState.enabled,
      running: indexerState.running,
      contractAddress: indexerState.contractAddress,
      rpcUrl: indexerState.rpcUrl,
      lastBlock: indexerState.lastBlock,
      lastSyncAt: indexerState.lastSyncAt,
      lastError: indexerState.lastError,
    },
    counts,
  });
});

/* GET /api/links?creator=0x... (creator optional → all links) */
router.get("/links", (req, res) => {
  const { creator } = req.query;
  let rows;
  if (creator) {
    if (!validAddress(creator)) return res.status(400).json({ error: "creator bukan alamat 0x yang valid" });
    rows = store.db
      .prepare("SELECT * FROM links WHERE creator = ? ORDER BY CAST(id AS INTEGER) DESC")
      .all(store.norm(creator));
  } else {
    rows = store.db.prepare("SELECT * FROM links ORDER BY CAST(id AS INTEGER) DESC").all();
  }
  res.json({ links: rows.map(linkToJson) });
});

/* GET /api/links/:id */
router.get("/links/:id", (req, res) => {
  const row = store.getLinkRow(req.params.id);
  if (!row) return res.status(404).json({ error: "tautan tidak ditemukan" });
  res.json({ link: linkToJson(row) });
});

/* GET /api/links/:id/payments */
router.get("/links/:id/payments", (req, res) => {
  const row = store.getLinkRow(req.params.id);
  if (!row) return res.status(404).json({ error: "tautan tidak ditemukan" });
  const payments = store.db
    .prepare("SELECT * FROM payments WHERE link_id = ? ORDER BY id DESC")
    .all(String(req.params.id));
  res.json({ linkId: req.params.id, payments: payments.map(paymentToJson) });
});

/* GET /api/payments?address=0x... — payments incoming to an address (as split recipient) */
router.get("/payments", (req, res) => {
  const { address } = req.query;
  if (!validAddress(address)) return res.status(400).json({ error: "parameter address (0x...) wajib dan harus valid" });
  const rows = store.db
    .prepare(
      `SELECT p.*, l.title AS link_title, r.bps AS recipient_bps
       FROM payments p
       JOIN link_recipients r ON r.link_id = p.link_id AND r.address = ?
       JOIN links l ON l.id = p.link_id
       ORDER BY p.id DESC`
    )
    .all(store.norm(address));
  const payments = rows.map((r) => {
    const shareWei = (BigInt(r.amount) * BigInt(r.recipient_bps)) / 10000n;
    return {
      ...paymentToJson(r),
      recipientBps: r.recipient_bps,
      receivedShare: fmt(shareWei.toString()),
      receivedShareWei: shareWei.toString(),
    };
  });
  res.json({ address: store.norm(address), payments });
});

/* POST /api/notify/subscribe { address } */
router.post("/notify/subscribe", (req, res) => {
  const { address } = req.body || {};
  if (!validAddress(address)) return res.status(400).json({ error: "address bukan alamat 0x yang valid" });
  store.db.prepare("INSERT OR IGNORE INTO subscriptions(address) VALUES(?)").run(store.norm(address));
  res.status(201).json({ subscribed: true, address: store.norm(address) });
});

/* GET /api/notifications?address=0x... */
router.get("/notifications", (req, res) => {
  const { address } = req.query;
  if (!validAddress(address)) return res.status(400).json({ error: "parameter address (0x...) wajib dan harus valid" });
  const rows = store.db
    .prepare("SELECT * FROM notifications WHERE address = ? ORDER BY id DESC")
    .all(store.norm(address));
  res.json({
    address: store.norm(address),
    notifications: rows.map((n) => ({
      id: n.id,
      linkId: n.link_id,
      payer: n.payer,
      amount: n.amount ? fmt(n.amount) : null,
      amountWei: n.amount,
      txHash: n.tx_hash,
      message: n.message,
      isRead: n.is_read === 1,
      createdAt: n.created_at,
    })),
  });
});

/* POST /api/dev/seed — demo data, development only */
router.post("/dev/seed", (req, res) => {
  if (process.env.NODE_ENV !== "development") {
    return res.status(404).json({ error: "endpoint seed hanya tersedia di NODE_ENV=development" });
  }
  const result = seedDemo();
  res.json({ seeded: true, ...result });
});

module.exports = router;

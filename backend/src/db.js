/**
 * db.js — SQLite storage for the AevumPay indexer/cache.
 *
 * The blockchain is the source of truth; this database is only a cache of
 * on-chain events (links, payments) plus off-chain extras (subscriptions,
 * notifications). Amounts are stored as TEXT (wei, smallest unit) to avoid
 * floating-point precision loss; the API formats them for display.
 */
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "..", "data", "aevumpay.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS links (
  id             TEXT PRIMARY KEY,           -- on-chain linkId (uint256 as string)
  creator        TEXT NOT NULL,              -- lowercase 0x address
  title          TEXT NOT NULL DEFAULT '',
  amount         TEXT NOT NULL DEFAULT '0',  -- wei (per-payment amount)
  spend_cap      TEXT NOT NULL DEFAULT '0',  -- wei, 0 = no cap
  total_received TEXT NOT NULL DEFAULT '0',  -- wei
  active         INTEGER NOT NULL DEFAULT 1,
  tx_hash        TEXT,
  block_number   INTEGER,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS link_recipients (
  link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  address TEXT NOT NULL,                     -- lowercase 0x address
  bps     INTEGER NOT NULL,                  -- basis points, 10000 = 100%
  PRIMARY KEY (link_id, address)
);

CREATE TABLE IF NOT EXISTS payments (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id      TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  payer        TEXT NOT NULL,                -- lowercase 0x address
  amount       TEXT NOT NULL,                -- wei
  tx_hash      TEXT NOT NULL,
  block_number INTEGER,
  log_index    INTEGER,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tx_hash, log_index)
);
CREATE INDEX IF NOT EXISTS idx_payments_link ON payments(link_id);
CREATE INDEX IF NOT EXISTS idx_payments_payer ON payments(payer);

CREATE TABLE IF NOT EXISTS subscriptions (
  address    TEXT PRIMARY KEY,               -- lowercase 0x address
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  address    TEXT NOT NULL,                  -- recipient of the notification (lowercase)
  link_id    TEXT,
  payer      TEXT,
  amount     TEXT,                           -- wei (this address's split share)
  tx_hash    TEXT,
  message    TEXT NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_address ON notifications(address);

CREATE TABLE IF NOT EXISTS indexer_state (
  key   TEXT PRIMARY KEY,
  value TEXT
);
`);

/* ---------------- helpers ---------------- */

const norm = (addr) => String(addr).trim().toLowerCase();

function getState(key) {
  const row = db.prepare("SELECT value FROM indexer_state WHERE key = ?").get(key);
  return row ? row.value : null;
}

function setState(key, value) {
  db.prepare(
    "INSERT INTO indexer_state(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(key, String(value));
}

/** Insert or refresh a link row + its recipients (idempotent, used by indexer & seed). */
function upsertLink({ id, creator, title, amount, spendCap, totalReceived, active, txHash, blockNumber, recipients }) {
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO links(id, creator, title, amount, spend_cap, total_received, active, tx_hash, block_number)
       VALUES(@id, @creator, @title, @amount, @spendCap, @totalReceived, @active, @txHash, @blockNumber)
       ON CONFLICT(id) DO UPDATE SET
         creator = excluded.creator,
         title = CASE WHEN excluded.title != '' THEN excluded.title ELSE links.title END,
         amount = excluded.amount,
         spend_cap = excluded.spend_cap,
         total_received = excluded.total_received,
         active = excluded.active,
         tx_hash = COALESCE(excluded.tx_hash, links.tx_hash),
         block_number = COALESCE(excluded.block_number, links.block_number)`
    ).run({
      id: String(id),
      creator: norm(creator),
      title: title || "",
      amount: String(amount ?? "0"),
      spendCap: String(spendCap ?? "0"),
      totalReceived: String(totalReceived ?? "0"),
      active: active === false ? 0 : 1,
      txHash: txHash || null,
      blockNumber: blockNumber ?? null,
    });

    if (Array.isArray(recipients) && recipients.length > 0) {
      db.prepare("DELETE FROM link_recipients WHERE link_id = ?").run(String(id));
      const ins = db.prepare("INSERT INTO link_recipients(link_id, address, bps) VALUES(?, ?, ?)");
      for (const r of recipients) ins.run(String(id), norm(r.address), Number(r.bps));
    }
  });
  tx();
}

function getLinkRow(id) {
  return db.prepare("SELECT * FROM links WHERE id = ?").get(String(id));
}

function getRecipients(linkId) {
  return db
    .prepare("SELECT address, bps FROM link_recipients WHERE link_id = ? ORDER BY bps DESC")
    .all(String(linkId));
}

function isSubscribed(address) {
  return !!db.prepare("SELECT 1 FROM subscriptions WHERE address = ?").get(norm(address));
}

/**
 * Record a payment (idempotent via UNIQUE(tx_hash, log_index)).
 * Returns true if newly inserted. Also bumps links.total_received and
 * creates notifications for subscribed recipients (their split share)
 * and a subscribed creator.
 */
function recordPayment({ linkId, payer, amount, totalReceived, txHash, blockNumber, logIndex }) {
  const link = getLinkRow(linkId);
  if (!link) return false;

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT OR IGNORE INTO payments(link_id, payer, amount, tx_hash, block_number, log_index)
         VALUES(?, ?, ?, ?, ?, ?)`
      )
      .run(String(linkId), norm(payer), String(amount), txHash, blockNumber ?? null, logIndex ?? null);
    if (info.changes === 0) return false; // already indexed

    if (totalReceived != null) {
      db.prepare("UPDATE links SET total_received = ? WHERE id = ?").run(String(totalReceived), String(linkId));
    } else {
      // Sum in JS with BigInt — wei amounts overflow SQLite's 64-bit INTEGER.
      const rows = db.prepare("SELECT amount FROM payments WHERE link_id = ?").all(String(linkId));
      const sum = rows.reduce((acc, r) => acc + BigInt(r.amount), 0n);
      db.prepare("UPDATE links SET total_received = ? WHERE id = ?").run(sum.toString(), String(linkId));
    }

    const recipients = getRecipients(linkId);
    const amountBig = BigInt(String(amount));
    const insNotif = db.prepare(
      `INSERT INTO notifications(address, link_id, payer, amount, tx_hash, message)
       VALUES(?, ?, ?, ?, ?, ?)`
    );
    const notified = new Set();
    for (const r of recipients) {
      if (!isSubscribed(r.address)) continue;
      const share = (amountBig * BigInt(r.bps)) / 10000n;
      insNotif.run(
        r.address,
        String(linkId),
        norm(payer),
        share.toString(),
        txHash,
        `Pembayaran masuk untuk tautan "${link.title || linkId}"`
      );
      notified.add(r.address);
    }
    if (isSubscribed(link.creator) && !notified.has(link.creator)) {
      insNotif.run(
        link.creator,
        String(linkId),
        norm(payer),
        String(amount),
        txHash,
        `Pembayaran masuk untuk tautan "${link.title || linkId}"`
      );
    }
    return true;
  });
  return tx();
}

module.exports = {
  db,
  DB_PATH,
  norm,
  getState,
  setState,
  upsertLink,
  getLinkRow,
  getRecipients,
  isSubscribed,
  recordPayment,
};

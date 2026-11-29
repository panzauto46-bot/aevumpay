/**
 * indexer.js — On-chain event indexer for AevumPay.sol.
 *
 * Reads LinkCreated / PaymentReceived / LinkRevoked / SpendCapUpdated events
 * via ethers.js and mirrors them into SQLite (cache only — chain stays the
 * source of truth). LinkCreated does not carry title/recipients, so on that
 * event we call getLink(linkId) to fetch the full definition.
 *
 * If AEVUM_RPC_URL or AEVUMPAY_CONTRACT_ADDRESS is missing, the indexer
 * stays OFF (clear log line) and the API server still runs normally.
 */
const { ethers } = require("ethers");
const { AEVUMPAY_ABI } = require("./abi");
const store = require("./db");

const state = {
  enabled: false,
  running: false,
  rpcUrl: process.env.AEVUM_RPC_URL || null,
  contractAddress: process.env.AEVUMPAY_CONTRACT_ADDRESS || null,
  lastBlock: null,
  lastError: null,
  lastSyncAt: null,
};

let provider = null;
let contract = null;
let timer = null;

async function handleLinkCreated(ev) {
  const linkId = ev.args.linkId.toString();
  let title = "";
  let recipients = [];
  let totalReceived = "0";
  let active = true;
  try {
    const link = await contract.getLink(ev.args.linkId);
    title = link.title || "";
    totalReceived = link.totalReceived.toString();
    active = link.active;
    recipients = (link.recipients || []).map((r) => ({ address: r.wallet, bps: Number(r.bps) }));
  } catch (err) {
    console.warn(`[indexer] getLink(${linkId}) gagal, simpan data event saja: ${err.shortMessage || err.message}`);
  }
  store.upsertLink({
    id: linkId,
    creator: ev.args.creator,
    title,
    amount: ev.args.amount.toString(),
    spendCap: ev.args.spendCap.toString(),
    totalReceived,
    active,
    txHash: ev.transactionHash,
    blockNumber: ev.blockNumber,
    recipients,
  });
}

async function handlePaymentReceived(ev) {
  const inserted = store.recordPayment({
    linkId: ev.args.linkId.toString(),
    payer: ev.args.payer,
    amount: ev.args.amount.toString(),
    totalReceived: ev.args.totalReceived.toString(),
    txHash: ev.transactionHash,
    blockNumber: ev.blockNumber,
    logIndex: ev.index ?? ev.logIndex ?? null,
  });
  if (inserted) {
    console.log(`[indexer] PaymentReceived link=${ev.args.linkId} amount=${ev.args.amount} tx=${ev.transactionHash}`);
  }
}

function handleLinkRevoked(ev) {
  store.db.prepare("UPDATE links SET active = 0 WHERE id = ?").run(ev.args.linkId.toString());
}

function handleSpendCapUpdated(ev) {
  store.db
    .prepare("UPDATE links SET spend_cap = ? WHERE id = ?")
    .run(ev.args.newCap.toString(), ev.args.linkId.toString());
}

async function syncOnce() {
  const latest = await provider.getBlockNumber();
  let from = state.lastBlock != null ? state.lastBlock + 1 : null;
  if (from == null) {
    const saved = store.getState("last_block");
    if (saved != null) {
      from = Number(saved) + 1;
    } else if (process.env.INDEXER_START_BLOCK) {
      from = Number(process.env.INDEXER_START_BLOCK);
    } else {
      from = latest; // fresh DB: start at chain head, no genesis scan
    }
  }
  if (from > latest) {
    state.lastBlock = latest;
    state.lastSyncAt = new Date().toISOString();
    return;
  }

  const [created, paid, revoked, capUpdated] = await Promise.all([
    contract.queryFilter(contract.filters.LinkCreated(), from, latest),
    contract.queryFilter(contract.filters.PaymentReceived(), from, latest),
    contract.queryFilter(contract.filters.LinkRevoked(), from, latest),
    contract.queryFilter(contract.filters.SpendCapUpdated(), from, latest),
  ]);

  // Process in chain order so payments land after their link exists.
  const all = [
    ...created.map((e) => ({ e, fn: handleLinkCreated })),
    ...paid.map((e) => ({ e, fn: handlePaymentReceived })),
    ...revoked.map((e) => ({ e, fn: handleLinkRevoked })),
    ...capUpdated.map((e) => ({ e, fn: handleSpendCapUpdated })),
  ].sort((a, b) => a.e.blockNumber - b.e.blockNumber || (a.e.index ?? 0) - (b.e.index ?? 0));

  for (const { e, fn } of all) await fn(e);

  state.lastBlock = latest;
  state.lastSyncAt = new Date().toISOString();
  state.lastError = null;
  store.setState("last_block", latest);
  if (all.length > 0) console.log(`[indexer] sync block ${from}..${latest}: ${all.length} event diproses`);
}

function startIndexer() {
  if (!state.rpcUrl || !state.contractAddress) {
    console.log(
      "[indexer] NONAKTIF — AEVUM_RPC_URL dan/atau AEVUMPAY_CONTRACT_ADDRESS kosong di .env. " +
        "Server API tetap jalan; isi keduanya setelah kontrak AevumPay di-deploy (Fase 3)."
    );
    return state;
  }
  if (!ethers.isAddress(state.contractAddress)) {
    console.log(`[indexer] NONAKTIF — AEVUMPAY_CONTRACT_ADDRESS tidak valid: ${state.contractAddress}`);
    state.lastError = "invalid contract address";
    return state;
  }

  state.enabled = true;
  provider = new ethers.JsonRpcProvider(state.rpcUrl);
  contract = new ethers.Contract(state.contractAddress, AEVUMPAY_ABI, provider);
  const pollMs = Number(process.env.INDEXER_POLL_MS || 15000);

  const tick = async () => {
    try {
      state.running = true;
      await syncOnce();
    } catch (err) {
      state.lastError = err.shortMessage || err.message;
      console.warn(`[indexer] sync gagal (akan dicoba lagi): ${state.lastError}`);
    } finally {
      state.running = false;
    }
  };

  console.log(`[indexer] AKTIF — kontrak ${state.contractAddress} via ${state.rpcUrl} (poll ${pollMs}ms)`);
  tick();
  timer = setInterval(tick, pollMs);
  return state;
}

function stopIndexer() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { startIndexer, stopIndexer, indexerState: state };

/**
 * server.js — Entry point: start API server + on-chain indexer.
 */
require("dotenv").config();
const { createApp } = require("./app");
const { startIndexer } = require("./indexer");

const PORT = Number(process.env.PORT || 3001);

const app = createApp();
const server = app.listen(PORT, () => {
  console.log(`[server] AevumPay backend jalan di http://localhost:${PORT} (NODE_ENV=${process.env.NODE_ENV || "development"})`);
  startIndexer();
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log(`[server] ${sig} diterima, berhenti...`);
    server.close(() => process.exit(0));
  });
}

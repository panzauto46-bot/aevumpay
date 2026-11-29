/**
 * app.js — Express app factory (no listen here; see server.js).
 */
const express = require("express");
const cors = require("cors");
const routes = require("./routes");

function createApp() {
  const app = express();

  // CORS open for local frontend development (tighten origin in production).
  app.use(cors());
  app.use(express.json());

  app.use("/api", routes);

  app.get("/", (req, res) => {
    res.json({
      service: "aevumpay-backend",
      description: "Indexer/cache + notifikasi untuk AevumPay (sumber kebenaran tetap on-chain)",
      endpoints: [
        "GET /api/health",
        "GET /api/links?creator=0x...",
        "GET /api/links/:id",
        "GET /api/links/:id/payments",
        "GET /api/payments?address=0x...",
        "POST /api/notify/subscribe",
        "GET /api/notifications?address=0x...",
        "POST /api/dev/seed (development only)",
      ],
    });
  });

  app.use((req, res) => res.status(404).json({ error: "endpoint tidak ditemukan" }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error("[api] error:", err);
    res.status(500).json({ error: "kesalahan server internal" });
  });

  return app;
}

module.exports = { createApp };

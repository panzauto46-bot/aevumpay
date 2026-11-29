/* AevumPay — konfigurasi terpusat (Fase 3 integrasi testnet Aevum)
   Sumber fakta jaringan: docs/aevum-testnet-research.md (29 Nov 2026).
   Kontrak belum ter-deploy (menunggu faucet) → contract.address kosong = MODE DEMO.
   Setelah deploy, isi HANYA contract.address di file ini. */
window.AEVUMPAY_CONFIG = {
  network: {
    name: "QDay Aevum",
    chainId: 44005,
    chainIdHex: "0xABE5",
    rpcUrl: "https://rpc-test.qday.info",
    explorerUrl: "https://explorer-test.qday.info",
    nativeCurrency: { name: "tQDAY", symbol: "tQDAY", decimals: 18 },
  },
  token: {
    symbol: "tUSD8",
    name: "tUSD8",
    address: "0x456569838f1d43009A91ebA4263147Afd7233483",
    decimals: 6,
  },
  contract: {
    address: "", // kosong = mode demo (kontrak belum ter-deploy ke Aevum testnet)
  },
  backend: {
    url: "http://localhost:3001",
  },
  app: {
    name: "AevumPay",
    version: "0.3.0 (integrasi wallet + kontrak + backend)",
    // Halaman bayar publik: pay.html?link=<id>
    payBaseUrl: "pay.html?link=",
  },
};

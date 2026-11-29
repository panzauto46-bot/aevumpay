# Riset Testnet Aevum (QDay) — untuk proyek AevumPay

Tanggal akses semua sumber: **29 Nov 2026, 05:48–05:49 WIB** (28 Nov 2026, 22:48–22:49 UTC).
Metode: `browser.search` + `browser.open` pada dokumentasi resmi QDay/Aevum, lalu uji RPC langsung dengan `curl` (read-only, tanpa wallet/transaksi).

> Aturan riset: hanya fakta dari halaman yang benar-benar dibuka. Semua URL di bawah disalin persis dari hasil pencarian/pembukaan halaman.

---

## 1. Tabel fakta utama

| # | Item | Nilai | Sumber (dibuka langsung) |
|---|------|-------|--------------------------|
| 1 | Nama jaringan | QDay Aevum (testnet) | https://wiki.qday.info/Knowledge/reference/chains |
| 2 | **RPC URL (HTTPS)** | `https://rpc-test.qday.info` | https://wiki.qday.info/Knowledge/reference/chains ; https://wiki.qday.info/Knowledge/technical/developer-guide/network-configuration/ ; https://qday.io/official-links |
| 3 | WebSocket | Wiki: `wss://rpc-test.qday.info` — **starter kit menyatakan TIDAK ada WebSocket** (lihat §6, ketidaksesuaian) | https://wiki.qday.info/Knowledge/reference/chains vs https://aevum-starter-kit.vercel.app/docs |
| 4 | **Chain ID** | `44005` (hex `0xABE5`) | https://wiki.qday.info/Knowledge/reference/chains ; https://wiki.qday.info/guide/faq |
| 5 | Token gas (native) | `tQDAY`, 18 desimal, ±1 gwei | https://wiki.qday.info/Knowledge/reference/chains ; https://aevum-starter-kit.vercel.app/docs |
| 6 | **tUSD8 (ERC-20 testnet)** | `0x456569838f1d43009A91ebA4263147Afd7233483`, **6 desimal** | https://qday.io/official-links ; https://wiki.qday.info/guide/faq (§3.8) ; https://qday.io/builder-challenge |
| 7 | Sifat tUSD8 | USDC-style: EIP-2612 `permit`, EIP-3009 signed transfers; EIP-712 domain `name: "tUSD8"`, `version: "2"` | https://aevum-starter-kit.vercel.app/docs |
| 8 | **Block explorer** | `https://explorer-test.qday.info` (Blockscout; API verifier: `https://explorer-test.qday.info/api`) | https://wiki.qday.info/Knowledge/technical/developer-guide/network-configuration/ ; https://wiki.qday.info/guide/faq (§3.5) |
| 9 | Kontrak faucet | `QDayFaucet` = `0xE5074CBbd046AFb491EB8692abD6cF7ECCC6dEE5` (Aevum · 44005) | https://qday.io/official-links |
| 10 | Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` | https://aevum-starter-kit.vercel.app/docs |
| 11 | EVM version | **Shanghai** (Cancun opcode TIDAK ada; bytecode Cancun deploy tapi revert `invalid opcode`) | https://aevum-starter-kit.vercel.app/docs |
| 12 | Token ERC-20 lain di Aevum | WQDAY `0x915E807e7EC1665889172902781FB851202A54dF` (18 des.), WABEL `0x4668107253E28C2b569E76Edb14B1E88c3b93de1` (18 des.) | https://wiki.qday.info/guide/faq (§3.8) |
| 13 | Jangan tertukar | `44001` = QDay Origin mainnet, `44003` = QDay Origin testnet, `44002` = QDay mainnet baru (belum rilis, parameter menyusul), `44005` = Aevum testnet saat ini | https://wiki.qday.info/guide/faq (§3.4) ; https://wiki.qday.info/Knowledge/reference/chains |

Parameter EIP-3085 resmi (untuk `wallet_addEthereumChain`), dari https://wiki.qday.info/Knowledge/reference/chains :

```json
{
  "chainId": "0xABE5",
  "chainName": "QDay Aevum",
  "rpcUrls": ["https://rpc-test.qday.info"],
  "blockExplorerUrls": ["https://explorer-test.qday.info"],
  "nativeCurrency": { "name": "tQDAY", "symbol": "tQDAY", "decimals": 18 }
}
```

Konfigurasi toolchain (dari https://wiki.qday.info/guide/faq §4.2 dan starter kit):

- Foundry: `forge create ... --rpc-url https://rpc-test.qday.info --private-key $PRIVATE_KEY --broadcast` (perlu `--broadcast`; skrip starter kit memakai transaksi **legacy type 0**, flag `--legacy` di `forge script`).
- Hardhat: network `url: "https://rpc-test.qday.info"`, `chainId: 44005`; wajib `evmVersion: "shanghai"` + `hardfork: "shanghai"`.
- Batasan RPC: `eth_getLogs` >1.000 blok gagal → baca log per potongan 1.000 blok (starter kit menyediakan `getLogsChunked` dari `@aevum-kit/aevum`).

---

## 2. Hasil uji RPC langsung (curl, 29 Nov 2026 05:49 WIB)

Perintah mengikuti contoh resmi di https://wiki.qday.info/Knowledge/technical/developer-guide/network-configuration/ (`eth_blockNumber`) dan pola JSON-RPC yang sama untuk metode lain. Semua panggilan **read-only**; tidak ada wallet dibuat, tidak ada transaksi dikirim.

```
=== eth_chainId ===
{"jsonrpc":"2.0","id":1,"result":"0xabe5"}

=== eth_blockNumber ===
{"jsonrpc":"2.0","id":2,"result":"0x42d93b"}

=== tUSD8 decimals() eth_call (to=0x456569838f1d43009A91ebA4263147Afd7233483, data=0x313ce567) ===
{"jsonrpc":"2.0","id":3,"result":"0x0000000000000000000000000000000000000000000000000000000000000006"}

=== tUSD8 symbol() eth_call (data=0x95d89b41) ===
{"jsonrpc":"2.0","id":4,"result":"0x000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000057455534438000000000000000000000000000000000000000000000000000000"}

=== net_version ===
{"jsonrpc":"2.0","id":5,"result":"44005"}
```

Interpretasi:

- `eth_chainId` = `0xabe5` = **44005** → cocok dengan dokumentasi. ✅
- `eth_blockNumber` = `0x42d93b` = **4.376.379** → chain hidup dan memproduksi blok saat diuji.
- `decimals()` = `6` → cocok dengan dokumentasi (6 desimal). ✅
- `symbol()` ter-decode = `tUSD8` (panjang 5; byte `74 55 53 44 38`) → alamat kontrak benar-benar token tUSD8. ✅
- `net_version` = `"44005"` → konsisten.

---

## 3. Faucet — tiga jalur (penting: ada perbedaan syarat antarjalur)

### 3a. Web faucet — https://faucet.qday.info/

Sumber: halaman faucet langsung (dibuka 29 Nov 2026), https://faucet.qday.info/ ; dirujuk juga dari https://qday.io/builder-challenge dan https://wiki.qday.info/guide/faq (§3.6).

- Jumlah: **5 tQDAY per klaim** (gas testnet; halaman faucet yang dibuka hanya menyebut tQDAY — untuk tUSD8 lihat jalur Discord di §3c dan catatan di §3d).
- Frekuensi: **sekali per 24 jam per alamat penerima**; ada batas total harian faucet (reset UTC).
- Gas: **tidak perlu gas** — faucet yang mengirim transaksi klaim, wallet boleh 0 tQDAY. Ini jalur untuk klaim pertama wallet baru.
- Wallet: **perlu connect wallet** (untuk mengisi alamat + switch network), tetapi **tidak ada tanda tangan**; ada **"quick bot check"** sebelum faucet mengirim dana on-chain. (Halaman tidak menyebut CAPTCHA dengan nama produk tertentu — hanya "bot check".)
- Penerima bisa alamat lain (diisi manual); pemeriksaan saldo mainnet berlaku ke alamat penerima.
- **Syarat saldo mainnet (anti-abuse): penerima harus memegang ±0,0001 ETH ATAU 1 USDT ATAU 1 USDC di Ethereum mainnet** (salah satu). Ini tertulis eksplisit di FAQ faucet dan dikonfirmasi starter kit: "The web faucet only pays addresses that hold a little ETH, USDT or USDC on Ethereum mainnet." (https://aevum-starter-kit.vercel.app/docs, bagian FAQ terakhir).
- Akun: tidak ada akun/registrasi; cukup wallet + bot check.

### 3b. Faucet di dalam dokumentasi (in-docs faucet) — https://wiki.qday.info/guide/start/faucet

Sumber: https://wiki.qday.info/guide/start/faucet (dibuka langsung).

- Widget connect wallet → switch ke QDay Aevum → memanggil kontrak faucet (`0xE5074CBbd046AFb491EB8692abD6cF7ECCC6dEE5`).
- Klaim di sini adalah **transaksi on-chain sehingga butuh sedikit gas tQDAY** — wallet 0 tQDAY harus klaim pertama dulu di faucet.qday.info.
- Cooldown per-alamat ditegakkan on-chain; widget menampilkan kapan bisa klaim lagi.
- Panel yang sama menampilkan saldo tQDAY/WABEL/WQDAY/tUSD8.

### 3c. Discord faucet (direkomendasikan untuk peserta challenge)

Sumber: https://aevum-starter-kit.vercel.app/docs (bagian "Discord faucet") dan https://qday.io/builder-challenge (FAQ "How do I get tUSD8?").

1. Gabung Discord QDay → di `#verify` reaksi ✅ untuk role **Verified**.
2. Di channel `#faucet`, jalankan `/faucet` + tempel alamat wallet; bot membalas privat dengan tautan transaksi.
3. Dapat **1 tQDAY + 5 tUSD8**, biasanya dalam beberapa detik.
4. **Sekali per akun Discord dan sekali per alamat**; akun Discord yang sangat baru bisa ditolak (bot memberi alasan). Habis → minta di help channel.
5. **Tidak ada pemeriksaan saldo Ethereum mainnet** → wallet testnet murni yang baru bisa klaim. Inilah jalur tUSD8 yang terdokumentasi paling jelas.
6. Perlu akun Discord (Verified). Tidak disebut CAPTCHA.

### 3d. Catatan soal tUSD8 dari web faucet

Halaman https://qday.io/builder-challenge (FAQ) menulis: "Paste your wallet address on the faucet to claim tQDAY for gas and tUSD8 for testing." Namun halaman https://faucet.qday.info/ yang dibuka langsung hanya mendokumentasikan klaim **5 tQDAY** dan tidak menyebut jumlah tUSD8. Jadi: **klaim tUSD8 via web faucet tidak terkonfirmasi dari halaman faucet itu sendiri**; jalur tUSD8 yang pasti terdokumentasi adalah Discord faucet (5 tUSD8). Alternatif tanpa faucet sama sekali: local fork starter kit (`make deal TO=<address>` → 100 tUSD8 + 10 tQDAY, hanya di fork lokal).

### 3e. Kontradiksi yang perlu diketahui

FAQ di https://qday.io/builder-challenge menjawab "Do I need to hold ETH or stablecoins to get test tokens? — **No.**" Tetapi FAQ resmi https://faucet.qday.info/ dan starter kit menyatakan web faucet **wajib** saldo kecil Ethereum mainnet. Penjelasan yang konsisten: jawaban "No" itu benar untuk **Discord faucet**, sedangkan **web faucet** punya syarat saldo mainnet. Untuk AevumPay, rencanakan: wallet deployer butuh (a) akun Discord Verified untuk 1 tQDAY + 5 tUSD8, atau (b) alamat dengan ≥0,0001 ETH / 1 USDT / 1 USDC di Ethereum mainnet untuk 5 tQDAY via web faucet. (Riset ini tidak membuat wallet dan tidak mengklaim apa pun.)

---

## 4. Block explorer

- URL: **https://explorer-test.qday.info** — tempel tx hash / alamat wallet / alamat kontrak untuk status, konfirmasi, gas fee, transfer token. Sumber: https://wiki.qday.info/guide/faq (§3.5), https://wiki.qday.info/Knowledge/reference/chains.
- Verifier API: `https://explorer-test.qday.info/api` (https://wiki.qday.info/Knowledge/technical/developer-guide/network-configuration/).
- **Peringatan starter kit:** verifikasi kontrak di explorer **belum berfungsi** (`forge verify-contract` gagal untuk saat ini) → untuk submission, cantumkan alamat kontrak + tautan commit persis yang di-deploy di README, bukan mengandalkan halaman verified di explorer. Sumber: https://aevum-starter-kit.vercel.app/docs ("Contract verification on the explorer isn't working yet").
- Jangan pakai `explorer.qday.io` — itu mainnet (starter kit, FAQ "Which explorer?").

---

## 5. Aevum Builder Challenge #1 (DoraHacks) — detail teknis

Sumber utama: halaman DoraHacks langsung https://dorahacks.io/hackathon/qday/detail (crawl 13 Nov 2026), halaman resmi https://qday.io/builder-challenge , dan dokumentasi starter kit https://aevum-starter-kit.vercel.app/docs .

### Fakta challenge

| Item | Detail |
|------|--------|
| Halaman resmi | https://qday.io/builder-challenge |
| Halaman DoraHacks (daftar + submit) | https://dorahacks.io/hackathon/qday/detail |
| Periode build | 16 Nov – 11 Des 2026 |
| **Deadline submit** | **11 Des 2026, 08:00 UTC (16:00 HKT)** — terlambat tidak diterima |
| Judging | 12–14 Des 2026 |
| Demo Day | 15 Des 2026, 06:00 UTC (14:00 HKT) — top 5 presentasi live 3–5 menit via video call; **wajib hadir live, video rekaman tidak menggantikan** |
| Hadiah | Total $1.500 USDT: juara 1 $800, juara 2 $500, juara 3 $200; peserta juga dapat fast-track ke program builder mainnet QDay |
| Tim | Solo atau tim 2–4 orang (dibentuk sebelum event); semua anggota harus terdaftar |
| Biaya | Gratis, fully online |
| Bantuan | Discord QDay, Senin–Jumat 10:00–18:00 HKT (02:00–10:00 UTC), channel Builder Challenge (verify dulu) |

### Syarat deliverable / bukti on-chain (inti untuk AevumPay)

Dari https://dorahacks.io/hackathon/qday/detail ("How to submit") dan https://qday.io/builder-challenge ("One Flow, End to End"):

1. **Open-source code:** repo GitHub **publik** dengan kode bersih dan terbaca; lisensi permisif (MIT/Apache 2.0); kredit semua kode pihak ketiga (header lisensi dipertahankan, komentar sumber di atas snippet, daftar dependensi di README/NOTICE).
2. **Aevum integration (bukti on-chain):** bukti aplikasi memakai infrastruktur QDay — smart contract di Aevum Testnet / dApp QDay. **Semua settlement dan traffic transaksi wajib di QDay Aevum Testnet (44005)**; settlement di chain lain (mis. x402 di Base) tidak dihitung. Kriteria judging "Demo" menuntut **aktivitas on-chain yang bisa diverifikasi: tx hash yang terlihat, tautan explorer, perubahan state yang bisa dicek**. Starter kit menyarankan mencantumkan: alamat kontrak di Aevum (44005) + tautan explorer, tautan commit persis yang di-deploy, dan beberapa tx hash yang menunjukkan aplikasi bekerja.
3. **Live deployment:** demo yang berfungsi, antarmuka prototipe, atau Docker image yang menjalankan aplikasi. Demo harus bisa dibuka **tanpa login**; orang asing harus bisa menjalankan proyek dari README.
4. **Dokumentasi:** masalah yang diselesaikan, arsitektur sistem, alur kerja inti, teknologi yang dipakai (starter kit menambahkan: diagram arsitektur, referensi API, asumsi, keterbatasan, roadmap).
5. **Satu alur pembayaran stablecoin end-to-end** memakai tUSD8 yang sudah ter-deploy (jangan deploy ERC-20 sendiri sebagai pengganti). Tidak ada model kontrak yang diwajibkan; demo boleh satu aplikasi utuh atau API + interaksi testnet.
6. **Kode inti wajib ditulis selama periode build (16 Nov–11 Des)**; menambahkan tUSD8 ke produk lama atau submit produk lama apa adanya tidak dihitung. Boilerplate/scaffolding/library standar/template berlisensi boleh dipakai.
7. Kontrak hanya memakai **test token**; tidak ada token yang diterbitkan/dijanjikan. Tanpa kode berbahaya.
8. Checklist sebelum submit (starter kit): submit sebelum deadline (portal melambat di akhir), repo publik dan bisa dibuka logged-out, **tidak ada private key / `.env` / API key di repo maupun riwayat commit**, kontrak & pembayaran di Aevum testnet bukan jaringan lain, semua anggota tim terdaftar.

### Bobot penilaian (halaman resmi qday.io/builder-challenge)

UX & presentasi 15 · demo jelas & terstruktur 10 · dokumentasi 10 · inovasi & orisinalitas 20 · kualitas teknis & integrasi platform 15 · utilitas dunia nyata 15 · keamanan, kepercayaan & kontrol 15 (total 100). DoraHacks menambahkan kategori "Ecosystem contribution (reusable, open source)". Catatan: starter kit mengingatkan halaman DoraHacks adalah acuan bobot terkini dan "win over anything on this page".

### Track resmi

Invoice Payments · Payroll and Vesting · Crowdfunding · Confirmation of Payee · Decentralized Payments · Digital Ownership · Native AI Assistants · alat pembayaran bisnis lain. (Untuk Confirmation of Payee: registry ERC-8004 QDay masih internal testing dan tidak dibuka untuk challenge ini → mapping nama→alamat disimpan di kontrak sendiri.)

### Starter kit resmi

- Dokumentasi: https://aevum-starter-kit.vercel.app/docs
- Repo: `https://github.com/qday-io/aevum-starter-kit.git` (clone dengan `--recursive`; butuh Node 22+, pnpm, Foundry). Halaman qday.io/builder-challenge juga menautkan unduhan starter kit via Google Drive (tautan Drive tidak dibuka dalam riset ini).
- Isi relevan: kontrak contoh `Checkout.sol` (satu token + satu merchant; `orderId` bytes32 sekali bayar; event `Paid(orderId, payer, amount)` sebagai kuitansi), mode standar (approve + pay) dan mode **gasless** (EIP-3009 `receiveWithAuthorization` + relayer; pembeli tidak butuh tQDAY), paket `@aevum-kit/aevum` (konstanta chain/kontrak, `getLogsChunked`), local fork Aevum di `127.0.0.1:8555` dengan chain ID fork `440050` (state tUSD8 asli, saldo gratis via `make deal`), deploy ke testnet via Foundry keystore (`make deploy-aevum ACCOUNT=...`).
- Peringatan keamanan dari kit: jangan percaya `isPaid` saja — bandingkan juga nominalnya; relayer wajib dibatasi (hanya `payWithAuthorization` ke Checkout sendiri, hanya harga yang ditetapkan aplikasi, simulasi dulu, rate-limit, cap harian).

---

## 6. Ketidaksesuaian antar-sumber (dicatat apa adanya)

1. **WebSocket RPC:** Wiki (Chain parameters & Network Configuration) mencantumkan `wss://rpc-test.qday.info`. Starter kit menyatakan RPC "HTTPS only, no WebSocket" dan `watchContractEvent` via WS tidak akan connect → polling HTTPS. **Belum diuji** dalam riset ini (uji hanya HTTPS). Rekomendasi: desain AevumPay dengan polling HTTPS; jangan bergantung pada WS.
2. **Syarat saldo mainnet untuk faucet:** FAQ qday.io/builder-challenge bilang tidak perlu pegang ETH/stablecoin; FAQ faucet.qday.info + starter kit bilang web faucet wajib ±0,0001 ETH / 1 USDT / 1 USDC di Ethereum mainnet, Discord faucet tidak. (Lihat §3e.)
3. **tUSD8 dari web faucet:** qday.io/builder-challenge menyebut web faucet memberi tQDAY + tUSD8; halaman faucet.qday.info hanya mendokumentasikan 5 tQDAY. (Lihat §3d.)
4. **Verifikasi kontrak di explorer:** Wiki FAQ §3.5 menyebut explorer menampilkan "verified source code", tetapi starter kit menyatakan verifikasi belum bekerja. Ikuti starter kit untuk perencanaan submission.

## 7. Yang TIDAK ditemukan / tidak dikerjakan

- Tidak ditemukan: rate limit RPC publik, daftar RPC alternatif/resmi lain, alamat paymaster publik tUSD8 (starter kit: "there's no public paymaster that takes tUSD8 yet" — gasless dilakukan via relayer sendiri), bundler ERC-4337 resmi untuk challenge (tidak ada; normal wallet + tUSD8 cukup).
- Tautan Google Drive starter kit dari qday.io/builder-challenge tidak dibuka (repo GitHub resmi sudah cukup sebagai sumber).
- Sesuai aturan tugas: **tidak dibuat wallet, tidak ada klaim faucet, tidak ada transaksi, tidak ada pendaftaran/submission DoraHacks.**

## 8. Daftar sumber yang dibuka

1. https://wiki.qday.info/Knowledge/reference/chains — Chain parameters
2. https://wiki.qday.info/Knowledge/technical/developer-guide/network-configuration/ — Network Configuration
3. https://wiki.qday.info/guide/faq — FAQ (quick reference, §3.3–3.8, §4.2)
4. https://wiki.qday.info/guide/start/faucet — Get testnet tokens (in-docs faucet)
5. https://qday.io/official-links — Official Links & Addresses (terverifikasi 10 Nov 2026)
6. https://qday.io/builder-challenge — Aevum Builder Challenge #1 (halaman resmi)
7. https://aevum-starter-kit.vercel.app/docs — Docs · Aevum Starter Kit
8. https://dorahacks.io/hackathon/qday/detail — Aevum Builder Challenge #1 (DoraHacks)
9. https://faucet.qday.info/ — QDAY Aevum Faucet (FAQ)
10. Uji langsung: `POST https://rpc-test.qday.info` (`eth_chainId`, `eth_blockNumber`, `eth_call` decimals/symbol tUSD8, `net_version`) — hasil mentah di §2.

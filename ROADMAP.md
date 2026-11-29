# ROADMAP — AevumPay

**Proyek:** Aevum Builder Challenge #1 (QDay, DoraHacks)
**Deadline submit:** 11 Desember 2026, 16:00 HKT (15:00 WIB)
**Penjurian:** 12–14 Desember 2026 · **Demo Day (Top 5):** 15 Desember 2026

Progres dikerjakan per fase. Setiap fase punya checklist; fase berikutnya dimulai setelah fase sebelumnya terverifikasi.

---

## Fase 0 — Perencanaan ✅ (27 Nov 2026)

- [x] Baca detail hackathon Aevum Builder Challenge #1 (DoraHacks)
- [x] Tentukan konsep produk: tautan pembayaran + split otomatis + spend cap
- [x] PRD.md — kebutuhan produk lengkap
- [x] ARCHITECTURE.md — arsitektur, diagram alur, struktur folder
- [x] ROADMAP.md — dokumen ini
- [x] README.md — overview untuk juri (Inggris)

---

## Fase 1 — Frontend UI/UX ✅ (selesai dibangun, menunggu review Pandu)

Dibangun oleh **Antigravity CLI (agy)** model **Gemini 4 Argon (Medium)** berdasarkan PRD.md + ARCHITECTURE.md (ZCode CLI tidak bisa dipakai — API menolak 429 "Insufficient balance"; token gratis Start Plan hanya untuk aplikasi desktop). Hasilnya ditunjukkan ke Pandu dulu sebelum lanjut ke smart contract.

- [x] Mockup satu halaman: demo HP interaktif di atas + grid semua layar di bawah
- [x] Layar Dashboard (statistik, daftar tautan, status)
- [x] Layar Buat Tautan Pembayaran (form penerima dinamis, indikator total 100%, pratinjau split)
- [x] Layar Halaman Bayar (ringkasan, rincian split, tombol bayar)
- [x] Layar Riwayat (pembayaran masuk + tx hash)
- [x] Layar Pengaturan Batas (spend cap, revoke)
- [x] State kosong / loading / error / sukses di semua layar relevan
- [x] Semua tombol, tab, navigasi berfungsi (bukan gambar statis)
- [x] Dark theme modern, responsif HP & desktop
- [x] Verifikasi: jalan di localhost, semua aset 200, screenshot bukti (`screenshots/`)
- [ ] **Review Pandu** — persetujuan desain sebelum Fase 2

---

## Fase 2 — Smart Contract ⏳

- [ ] `AevumPay.sol`: createLink, pay (split atomik), revokeLink, setSpendCap, getter
- [ ] Event lengkap: LinkCreated, PaymentReceived, LinkRevoked, SpendCapUpdated
- [ ] Keamanan: checks-effects-interactions, validasi bps = 10000, least privilege
- [ ] Unit test: split tepat 100%, rounding dust, cap ditolak, revoke berfungsi, akses bukan-creator ditolak
- [ ] Kompilasi bersih tanpa warning kritis

---

## Fase 3 — Integrasi Testnet Aevum ⏳

- [x] Konfirmasi chain ID, RPC, explorer, alamat tUSD8 dari starter kit/dokumentasi QDay (docs/aevum-testnet-research.md: chain 44005, RPC https://rpc-test.qday.info, tUSD8 6 desimal)
- [ ] Ambil token testnet dari faucet (gas + tUSD8)
- [ ] Deploy `AevumPay.sol` ke Aevum testnet
- [ ] Verifikasi source code di explorer
- [x] Hubungkan frontend ke kontrak (ethers.js): buat tautan, bayar (approve → pay), riwayat dari event — kode integrasi selesai 29 Nov 2026 (wallet.js/api.js/pay.html, config terpusat); mode nyata aktif otomatis setelah `contract.address` diisi di frontend-v2/js/config.js
- [ ] Uji end-to-end: buat tautan → bayar → split masuk → cap ditolak → revoke (menunggu deploy)
- [ ] Catat alamat kontrak + tx hash bukti demo

---

## Fase 4 — Demo & Submit ⏳

- [ ] Naskah demo < 3 menit (docs/demo-script.md)
- [ ] Rekam video demo end-to-end
- [ ] Repo GitHub publik: kode bersih, README final, lisensi MIT
- [ ] Teks submit DoraHacks (docs/submission.md): masalah, solusi, arsitektur, tautan repo + demo + kontrak
- [ ] Submit sebelum 11 Desember 2026, 16:00 HKT
- [ ] Siapkan presentasi 3–5 menit (jika masuk Top 5 Demo Day)

---

## Catatan Progres

| Tanggal | Fase | Catatan |
|---------|------|---------|
| 27 Nov 2026 | Fase 0 | Perencanaan selesai: PRD, ARCHITECTURE, ROADMAP, README |
| 27 Nov 2026 | Fase 1 | Frontend UI/UX mulai dibangun ZCode CLI |
| 27 Nov 2026 | Fase 1 | ⚠️ ZCode CLI gagal jalan: API menolak 429 "Insufficient balance or no resource package" (dicoba GLM-5.3-Flash & GLM-5.3). Token gratis Start Plan tampaknya hanya bisa dipakai di aplikasi desktop ZCode, bukan lewat CLI/API. Frontend belum terbangun — menunggu keputusan: aktifkan paket Coding Plan berbayar untuk API, atau bangun lewat jalur lain. |
| 27 Nov 2026 | Fase 1 | ✅ Frontend selesai dibangun **Antigravity CLI (agy) model Gemini 4 Argon (Medium)** (keputusan Pandu): 5 layar + 4 state wajib, demo HP interaktif + grid layar, dark theme, terverifikasi localhost (semua aset 200) + screenshot di `screenshots/`. Menunggu review Pandu sebelum Fase 2. |
| 29 Nov 2026 | Fase 1 | 🔄 Pandu membuka lagi proyek ("Kita buat aja yah") + kirim video referensi desain — frontend dibangun ulang 1:1 sesuai referensi di `frontend-v2/` (Home dark + sheet putih, kartu link kuning/teal/biru, Recipients, Send kalkulator + swipe confirm + sukses hijau; konten AevumPay/tUSD8). Terverifikasi localhost + screenshot di `frontend-v2/screenshots/`. Menunggu review Pandu sebelum Fase 2. |
| 29 Nov 2026 | Fase 2–4 | ✅ Smart contract AevumPay.sol selesai + 33/33 unit test lolos (Hardhat, diverifikasi ulang koordinator). ✅ Backend Express+SQLite (links/payments/notifications/indexer event) lolos tes curl. ✅ Riset testnet Aevum: RPC https://rpc-test.qday.info, chain 44005, tUSD8 0x456569838f1d43009A91ebA4263147Afd7233483 (6 desimal) — docs/aevum-testnet-research.md. ✅ Video demo 2:46 (docs/demo-video.mp4, rantai lokal Hardhat + mode demo; jujur "testnet deployment pending faucet"). ⚠️ Deploy testnet BELUM: faucet butuh akun Discord Verified atau alamat bersaldo mainnet (perlu Pandu). ⚠️ Repo GitHub BELUM terbuat: GitHub App Muse tidak bisa membuat repo (403) — Pandu perlu buat repo kosong `aevumpay` + beri akses, push 1 perintah (manifest siap). README Inggris + LICENSE MIT sudah dibuat. |
| 29 Nov 2026 | Fase 3 | ✅ Integrasi frontend: config Aevum terpusat, koneksi wallet MetaMask (ethers v6, saldo tUSD8 asli via RPC), data backend API + fallback mock, buat tautan/kirim/revoke/cap on-chain (aktif setelah deploy), halaman bayar publik `pay.html?link=<id>` (split, cap, nonaktif, tidak ditemukan), onboarding, QR terima, notifikasi, riwayat+detail tx, keadaan kosong/error. Backend TOKEN_DECIMALS diperbaiki 18→6. Terverifikasi localhost + CDP screenshot di `frontend-v2/verify-integration/` (9 layar, tanpa error JS aplikasi). Kontrak BELUM ter-deploy (menunggu faucet) → mode demo. |

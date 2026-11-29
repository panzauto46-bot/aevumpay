# PRD — AevumPay: Tautan Pembayaran Stablecoin + Split Otomatis + Batas Pengeluaran

**Proyek:** Aevum Builder Challenge #1 (QDay, DoraHacks)
**Nama produk:** AevumPay
**Status dokumen:** v1.0 — Fase perencanaan
**Tanggal:** 27 November 2026
**Deadline submit:** 11 Desember 2026, 16:00 HKT (15:00 WIB)

---

## 1. Latar Belakang

QDay adalah jaringan EVM-compatible yang dirancang untuk pembayaran terprogram (programmable payments), agen otonom, dan settlement cepat. Testnet resminya bernama **Aevum**, dengan token uji **tUSD8** (stablecoin testnet).

Hackathon Aevum Builder Challenge #1 menantang builder untuk mengirimkan **satu alur pembayaran stablecoin yang praktis dan end-to-end**: smart contract + interface sederhana + source code terverifikasi + demo singkat, semua berjalan di testnet Aevum.

Masalah nyata di dunia pembayaran kripto hari ini:

1. **Membayar dengan stablecoin masih ribet untuk orang awam.** Merchant/freelancer harus membagikan alamat wallet yang panjang, pembayar harus menyalin alamat + mengetik nominal manual — rawan salah kirim dan salah nominal.
2. **Pembagian hasil (split) masih manual.** Tim kecil, kreator, atau merchant dengan mitra sering harus membagi pembayaran ke beberapa penerima (mis. 70% pemilik, 20% tim, 10% donasi). Saat ini dilakukan manual satu per satu — lambat, rawan salah hitung, tidak transparan.
3. **Tidak ada kontrol pengeluaran bawaan.** Wallet biasa tidak punya batas pengeluaran (spend cap) per periode. Sekali kunci bocor atau agen otomatis salah perilaku, seluruh saldo bisa terkuras. Juri hackathon ini secara eksplisit menilai aspek **keamanan & kontrol**: spend caps, session keys, revocation.

AevumPay menjawab tiga masalah itu dalam satu alur yang bisa didemokan dalam waktu kurang dari 3 menit.

---

## 2. Masalah yang Diselesaikan

| # | Masalah | Dampak | Solusi AevumPay |
|---|---------|--------|-----------------|
| 1 | Alamat wallet panjang & nominal diketik manual | Salah kirim, salah nominal, pembeli enggan membayar | **Tautan pembayaran** (payment link) dengan nominal + penerima sudah terkunci di tautan |
| 2 | Split pembayaran manual ke banyak penerima | Lambat, tidak transparan, rawan sengketa | **Split otomatis on-chain**: satu pembayaran masuk langsung terbagi sesuai persentase yang diatur |
| 3 | Tidak ada batas pengeluaran | Risiko saldo terkuras habis | **Spend cap** per tautan/periode + tombol **cabut (revoke)** instan |

---

## 3. Target Pengguna

**Pengguna utama (MVP):**
- **Freelancer & kreator** yang menerima pembayaran jasa dalam stablecoin dan ingin membagi hasil ke kolaborator secara transparan.
- **Merchant kecil / penjual online** yang ingin tautan pembayaran siap dibagikan (WhatsApp, media sosial, invoice) tanpa perlu website.
- **Tim kecil (2–5 orang)** yang menerima pembayaran proyek bersama dan ingin pembagian otomatis sesuai kesepakatan.

**Pengguna lanjutan (roadmap):**
- Agen AI/otomatis yang perlu membayar layanan dengan batas pengeluaran terprogram.
- Komunitas/DAO kecil yang mengumpulkan iuran dengan split ke kas + operasional.

**Karakter pengguna:** tidak harus paham kripto secara mendalam; alur harus bisa diselesaikan pembayar dalam < 1 menit.

---

## 4. Konsep Produk

AevumPay adalah aplikasi pembayaran stablecoin di testnet Aevum dengan tiga pilar:

1. **Buat tautan pembayaran** — pengguna menentukan: nama/judul pembayaran, nominal tUSD8, daftar penerima + persentase split, dan batas pengeluaran. Hasilnya adalah satu tautan unik yang bisa dibagikan.
2. **Pembayar membuka tautan** — melihat ringkasan yang jelas (siapa menerima berapa), menghubungkan wallet, dan membayar dalam satu transaksi.
3. **Kontrak membagi otomatis** — smart contract menerima pembayaran dan langsung mendistribusikan ke semua penerima sesuai persentase, mencatat riwayat on-chain, dan menegakkan spend cap.

Semua alur tercatat on-chain sehingga transparan dan bisa diverifikasi di explorer Aevum.

---

## 5. Fitur

### 5.1 Fitur MVP (wajib untuk submit hackathon)

| ID | Fitur | Deskripsi | Kriteria selesai |
|----|-------|-----------|------------------|
| F1 | Buat tautan pembayaran | Form: judul, nominal tUSD8, daftar penerima (alamat + %), batas pengeluaran (opsional). Validasi total split = 100%. | Tautan ter-generate dan tersimpan on-chain |
| F2 | Halaman bayar publik | Halaman dari tautan: ringkasan pembayaran, rincian split, tombol hubungkan wallet + bayar | Pembayar bisa menyelesaikan pembayaran dalam 1 transaksi |
| F3 | Split otomatis on-chain | Kontrak mendistribusikan dana ke penerima sesuai % saat pembayaran masuk | Saldo penerima bertambah sesuai % (bukti tx hash) |
| F4 | Batas pengeluaran (spend cap) | Batas maksimal total yang bisa diterima/dibayarkan per tautan; pembayaran yang melampaui batas ditolak kontrak | Transaksi di atas cap gagal dengan pesan jelas |
| F5 | Cabut tautan (revoke) | Pembuat bisa menonaktifkan tautan kapan saja; tautan nonaktif tidak bisa dibayar | Halaman bayar menampilkan status nonaktif |
| F6 | Dashboard & riwayat | Daftar tautan saya, status (aktif/nonaktif/terpenuhi), riwayat pembayaran masuk + tx hash | Data terbaca dari kontrak |
| F7 | Status & umpan balik jelas | Setiap aksi punya status: menunggu, memproses, berhasil, gagal (dengan pesan bahasa sederhana) | Tidak ada aksi tanpa umpan balik |

### 5.2 Fitur lanjutan (jika waktu memungkinkan / roadmap pasca-hackathon)

| ID | Fitur | Catatan |
|----|-------|---------|
| L1 | Tautan tanpa nominal tetap (pembayar isi sendiri) | Untuk donasi/tip |
| L2 | Batas pengeluaran per periode (harian/mingguan) + reset otomatis | Mirip session key limit |
| L3 | QR code untuk tautan pembayaran | Untuk pembayaran tatap muka |
| L4 | Notifikasi pembayaran masuk | Via event listener |
| L5 | Multi-token (stablecoin lain di Aevum) | Arsitektur disiapkan sejak awal |
| L6 | Session key untuk agen otomatis | Sesuai arah QDay (agentic payments) |

---

## 6. User Flow

### 6.1 Flow A — Pembuat membuat tautan pembayaran

1. Pembuat membuka AevumPay → menghubungkan wallet.
2. Klik "Buat Tautan Pembayaran".
3. Mengisi: judul (mis. "Bayar desain logo"), nominal (mis. 100 tUSD8).
4. Menambah penerima split: alamat wallet + persentase (mis. Saya 70%, Tim 30%). Total harus 100%.
5. (Opsional) Mengatur batas pengeluaran: maks total diterima per tautan.
6. Klik "Buat Tautan" → transaksi on-chain → tautan unik muncul + tombol salin.
7. Pembuat membagikan tautan ke pembayar.

### 6.2 Flow B — Pembayar membayar

1. Pembayar membuka tautan.
2. Melihat ringkasan: judul, nominal, rincian siapa menerima berapa.
3. Menghubungkan wallet.
4. Klik "Bayar" → konfirmasi di wallet → transaksi diproses.
5. Status berubah: Memproses → Berhasil (dengan tautan tx di explorer).
6. Dana otomatis terbagi ke penerima oleh kontrak.

### 6.3 Flow C — Pembuat memantau & mengontrol

1. Dashboard menampilkan semua tautan + status + total diterima.
2. Riwayat menampilkan setiap pembayaran (waktu, nominal, tx hash).
3. Pembuat bisa menonaktifkan (revoke) tautan kapan saja.

### 6.4 Flow D — Kasus tepi (edge cases)

- Pembayaran melebihi spend cap → ditolak kontrak, pesan jelas di UI.
- Tautan sudah dinonaktifkan → halaman bayar menampilkan "Tautan tidak aktif".
- Wallet belum terhubung / jaringan salah → panduan langkah demi langkah.
- Transaksi gagal/gas kurang → pesan error bahasa sederhana + tombol coba lagi.
- Split tidak 100% → form menolak sebelum transaksi.

---

## 7. Kebutuhan Fungsional

| ID | Kebutuhan |
|----|-----------|
| KF1 | Sistem harus memungkinkan pembuatan tautan pembayaran dengan nominal tetap dalam tUSD8 |
| KF2 | Sistem harus mendukung 1–10 penerima split per tautan, total persentase tepat 100% |
| KF3 | Sistem harus mendistribusikan pembayaran secara otomatis dan atomik (semua penerima dibayar dalam satu transaksi) |
| KF4 | Sistem harus menegakkan spend cap per tautan di level smart contract (bukan hanya UI) |
| KF5 | Sistem harus memungkinkan revoke tautan oleh pembuat; tautan ter-revoke tidak dapat dibayar |
| KF6 | Sistem harus mencatat setiap pembayaran sebagai event on-chain (pembayar, nominal, waktu, tautan) |
| KF7 | Sistem harus menampilkan riwayat pembayaran dari event on-chain |
| KF8 | Sistem harus memvalidasi input di UI sebelum transaksi (alamat valid, % > 0, total 100%, nominal > 0) |
| KF9 | Sistem harus memberikan umpan balik status untuk setiap transaksi (pending/sukses/gagal) |
| KF10 | Sistem harus berjalan di testnet Aevum dengan token tUSD8 |

---

## 8. Kebutuhan Non-Fungsional

| ID | Kebutuhan | Target |
|----|-----------|--------|
| KNF1 | Keamanan kontrak | Pola checks-effects-interactions, tidak ada fungsi withdraw bebas, hanya pembuat yang bisa revoke tautannya |
| KNF2 | Kejelasan UX | Bahasa sederhana, status selalu terlihat, error tidak memakai jargon teknis mentah |
| KNF3 | Responsif | Nyaman di HP dan desktop (pembayar mayoritas dari HP) |
| KNF4 | Kecepatan demo | Alur buat tautan → bayar → split selesai < 3 menit |
| KNF5 | Transparansi | Semua pembayaran punya tx hash yang bisa dibuka di explorer |
| KNF6 | Keterbacaan kode | Kode bersih, berkomentar, siap diverifikasi (verified source) |
| KNF7 | Dokumentasi | README + PRD + arsitektur + roadmap lengkap (kriteria juri) |
| KNF8 | Open source | Repo GitHub publik dengan lisensi jelas (MIT) |

---

## 9. Kriteria Sukses Demo (untuk penjurian)

Demo dianggap sukses jika dalam satu rekaman < 3 menit terlihat:

1. ✅ Pembuat membuat tautan pembayaran 100 tUSD8 dengan split 70/30 ke dua alamat.
2. ✅ Pembayar membuka tautan, melihat rincian split, membayar.
3. ✅ Saldo kedua penerima bertambah sesuai persentase (ditunjukkan via explorer/UI).
4. ✅ Percobaan pembayaran yang melampaui spend cap **ditolak**.
5. ✅ Pembuat menonaktifkan tautan; halaman bayar berubah status.
6. ✅ Riwayat pembayaran tampil dengan tx hash yang bisa diklik ke explorer.

Pemetaan ke kriteria juri:

| Kriteria juri | Cara AevumPay memenuhinya |
|---------------|---------------------------|
| UX & presentasi | UI bersih, bahasa sederhana, alur 1 menit untuk pembayar |
| Demo jelas + bukti on-chain | Tx hash & event untuk setiap langkah demo |
| Dokumentasi lengkap | PRD, ARCHITECTURE, ROADMAP, README |
| Inovasi | Kombinasi payment link + split + spend cap dalam satu kontrak sederhana |
| Kualitas teknis & integrasi | Kontrak di Aevum testnet, tUSD8, verified source |
| Utilitas nyata | Freelancer/merchant/tim kecil — masalah nyata hari ini |
| Keamanan & kontrol | Spend cap on-chain, revoke instan, least-privilege |
| Kontribusi open source | Repo publik MIT, struktur modular bisa dipakai ulang |

---

## 10. Batasan & Asumsi

- Hanya testnet Aevum + token tUSD8 (sesuai aturan hackathon; tidak ada token bernilai nyata).
- MVP tidak menangani: refund otomatis, multi-chain, fiat on-ramp, KYC.
- Wallet yang didukung: wallet EVM umum (MetaMask dan sejenisnya) via provider browser.
- Alamat kontrak & RPC Aevum diisi setelah Fase 3 (integrasi testnet); frontend Fase 1 memakai data mock yang realistis.

---

## 11. Risiko & Mitigasi

| Risiko | Mitigasi |
|--------|----------|
| RPC/chain ID Aevum belum diketahui pasti | Konfirmasi dari dokumentasi/starter kit QDay di awal Fase 3; arsitektur memakai konfigurasi terpusat |
| Faucet tUSD8 terbatas | Minta token testnet sejak awal Fase 3; demo memakai nominal kecil |
| Waktu sempit (deadline 11 Des) | Fase 1 frontend selesai dulu (bisa didemokan sebagai mockup), kontrak dibuat sesederhana mungkin |
| Bug split (rounding) | Persentase dalam basis poin (10000 = 100%); sisa pembulatan ke penerima pertama; unit test |
| Reentrancy | Pola checks-effects-interactions + distribusi via transfer token standar |

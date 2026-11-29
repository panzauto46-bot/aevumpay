# ARCHITECTURE — AevumPay

**Proyek:** Aevum Builder Challenge #1 (QDay, DoraHacks)
**Produk:** AevumPay — tautan pembayaran stablecoin (tUSD8) + split otomatis + batas pengeluaran di testnet Aevum
**Status:** v1.0 — Fase perencanaan
**Tanggal:** 27 November 2026

---

## 1. Gambaran Umum

AevumPay terdiri dari tiga lapisan:

1. **Frontend (web app)** — antarmuka untuk pembuat tautan dan pembayar. Fase 1 dibangun sebagai mockup interaktif HTML/CSS/JS murni (data mock), Fase 3 dihubungkan ke kontrak via ethers.js.
2. **Smart contract (`AevumPay.sol`)** — menyimpan definisi tautan pembayaran, menegakkan spend cap, menerima pembayaran tUSD8, dan mendistribusikan split secara atomik.
3. **Token tUSD8 (ERC-20 testnet)** — stablecoin uji di Aevum yang dipakai sebagai alat pembayaran. Pembayaran dilakukan dengan pola `transferFrom` (pembayar menyetujui/approve kontrak, lalu kontrak menarik & membagi).

Semua state penting (tautan, split, cap, riwayat) hidup **on-chain**; frontend hanya membaca dan menampilkan. Tidak ada backend server — ini membuat sistem sederhana, transparan, dan mudah diverifikasi juri.

---

## 2. Diagram Arsitektur

```mermaid
flowchart TB
    subgraph Pengguna
        P[Pembuat tautan<br/>freelancer / merchant]
        B[Pembayar]
    end

    subgraph Frontend["Frontend AevumPay (web)"]
        DASH[Dashboard & Riwayat]
        CREATE[Buat Tautan Pembayaran]
        PAY[Halaman Bayar Publik]
        SET[Pengaturan Batas Pengeluaran]
    end

    subgraph Chain["Testnet Aevum (QDay)"]
        CONTRACT[AevumPay.sol<br/>tautan • split • spend cap • revoke]
        TOKEN[tUSD8 ERC-20<br/>stablecoin testnet]
        EXPLORER[Block Explorer Aevum<br/>bukti tx & event]
    end

    P -->|hubungkan wallet| DASH
    P --> CREATE
    P --> SET
    B -->|buka tautan| PAY

    CREATE -->|createLink| CONTRACT
    PAY -->|approve + pay| CONTRACT
    SET -->|revoke / atur cap| CONTRACT
    DASH -->|baca event & state| CONTRACT

    CONTRACT -->|transferFrom + distribusi split| TOKEN
    CONTRACT -->|emit event| EXPLORER
```

---

## 3. Diagram Alur (Sequence)

### 3.1 Buat tautan → Bayar → Split otomatis

```mermaid
sequenceDiagram
    actor Pembuat
    actor Pembayar
    participant UI as Frontend AevumPay
    participant C as AevumPay.sol
    participant T as tUSD8 (ERC-20)

    Pembuat->>UI: Isi judul, nominal, penerima + %, spend cap
    UI->>UI: Validasi (total split = 100%, alamat valid)
    UI->>C: createLink(judul, nominal, penerima[], bps[], cap)
    C-->>UI: Event LinkCreated(linkId)
    UI-->>Pembuat: Tautan pembayaran siap dibagikan

    Pembayar->>UI: Buka tautan
    UI->>C: getLink(linkId)
    C-->>UI: Detail tautan + rincian split
    Pembayar->>UI: Klik Bayar
    UI->>T: approve(AevumPay, nominal)
    UI->>C: pay(linkId)
    C->>C: Cek aktif + spend cap
    C->>T: transferFrom(pembayar, kontrak, nominal)
    C->>T: transfer ke tiap penerima sesuai bps
    C-->>UI: Event PaymentReceived(linkId, pembayar, nominal)
    UI-->>Pembayar: Berhasil + tautan tx explorer
```

### 3.2 Spend cap & revoke

```mermaid
sequenceDiagram
    actor Pembuat
    actor Pembayar
    participant UI as Frontend AevumPay
    participant C as AevumPay.sol

    Pembayar->>UI: Bayar tautan yang sudah mencapai cap
    UI->>C: pay(linkId)
    C-->>UI: Revert "Spend cap exceeded"
    UI-->>Pembayar: Pesan jelas: batas tercapai

    Pembuat->>UI: Klik Nonaktifkan tautan
    UI->>C: revokeLink(linkId)
    C-->>UI: Event LinkRevoked(linkId)
    Pembayar->>UI: Buka tautan
    UI->>C: getLink(linkId)
    C-->>UI: active = false
    UI-->>Pembayar: Tampilan "Tautan tidak aktif"
```

---

## 4. Komponen Frontend

Fase 1: satu halaman mockup interaktif (HTML/CSS/JS murni, tanpa build step) berisi semua layar. Fase 3: logika yang sama dihubungkan ke kontrak.

| Layar | Fungsi | Elemen kunci |
|-------|--------|--------------|
| **Dashboard** | Ringkasan tautan saya + total diterima | Kartu statistik, daftar tautan, status chip (Aktif/Nonaktif/Terpenuhi) |
| **Buat Tautan Pembayaran** | Form pembuatan tautan | Judul, nominal tUSD8, daftar penerima dinamis (alamat + %), indikator total 100%, spend cap opsional, pratinjau split |
| **Halaman Bayar** | Halaman publik dari tautan | Ringkasan pembayaran, rincian penerima, tombol hubungkan wallet + Bayar, status transaksi |
| **Riwayat** | Daftar pembayaran masuk | Waktu, tautan, nominal, pembayar, tx hash (tautan explorer) |
| **Pengaturan Batas** | Atur spend cap & revoke per tautan | Input cap, toggle aktif/nonaktif, konfirmasi revoke |

**State yang wajib ditampilkan (sesuai standar mockup):** kosong (belum ada tautan/riwayat), loading (memproses transaksi), error (transaksi gagal / jaringan salah), sukses.

**Standar interaksi:** semua tombol, tab, dan navigasi berfungsi; satu demo HP interaktif di bagian atas halaman + grid semua layar di bawahnya.

---

## 5. Komponen Smart Contract

### 5.1 `AevumPay.sol` (Solidity ^0.8.x, EVM)

**Struktur data:**

```solidity
struct Recipient {
    address wallet;
    uint16  bps;          // basis poin: 10000 = 100%
}

struct PaymentLink {
    address creator;
    string  title;
    uint256 amount;       // nominal tetap per pembayaran (tUSD8, 18 desimal mengikuti token)
    uint256 spendCap;     // 0 = tanpa batas
    uint256 totalReceived;
    bool    active;
    Recipient[] recipients;
}
```

**Fungsi utama:**

| Fungsi | Akses | Deskripsi |
|--------|-------|-----------|
| `createLink(title, amount, recipients, bps, spendCap)` | Publik | Membuat tautan; validasi total bps = 10000, 1–10 penerima, nominal > 0 |
| `pay(linkId)` | Publik | Menarik tUSD8 via `transferFrom`, mengecek cap, mendistribusikan split atomik |
| `revokeLink(linkId)` | Hanya creator | Menonaktifkan tautan |
| `setSpendCap(linkId, cap)` | Hanya creator | Mengubah batas pengeluaran |
| `getLink(linkId)` | View | Membaca detail tautan |
| `getLinksByCreator(addr)` | View | Daftar tautan milik pembuat |

**Event:**

```solidity
event LinkCreated(uint256 indexed linkId, address indexed creator, uint256 amount, uint256 spendCap);
event PaymentReceived(uint256 indexed linkId, address indexed payer, uint256 amount, uint256 totalReceived);
event LinkRevoked(uint256 indexed linkId);
event SpendCapUpdated(uint256 indexed linkId, uint256 newCap);
```

**Keamanan:**
- Pola **checks-effects-interactions**: state diperbarui sebelum transfer keluar.
- Split dihitung dalam basis poin; sisa pembulatan (dust) diberikan ke penerima pertama agar total selalu tepat.
- Tidak ada fungsi withdraw bebas — dana tidak pernah mengendap di kontrak (langsung didistribusikan dalam transaksi yang sama).
- Hanya `creator` yang bisa revoke/ubah cap tautannya (least privilege).
- Revert dengan pesan jelas (`Spend cap exceeded`, `Link inactive`) agar UI bisa menerjemahkan ke bahasa sederhana.

### 5.2 Integrasi tUSD8

- Alamat token tUSD8 di Aevum diisi via konfigurasi (`config.js` / variabel deploy) — tidak di-hardcode di banyak tempat.
- Alur bayar: `approve` → `pay`. UI menampilkan dua langkah ini sebagai satu alur terpandu.

---

## 6. Integrasi Testnet Aevum

| Item | Nilai | Status |
|------|-------|--------|
| Jaringan | Aevum (testnet resmi QDay.io) | — |
| Chain ID | *(diisi Fase 3 dari starter kit QDay)* | ⏳ |
| RPC URL | *(diisi Fase 3)* | ⏳ |
| Explorer | *(diisi Fase 3)* | ⏳ |
| Token | tUSD8 (ERC-20 testnet) | ⏳ alamat diisi Fase 3 |
| Faucet | *(diisi Fase 3)* | ⏳ |

Semua nilai jaringan terpusat di satu file konfigurasi frontend + satu file konfigurasi deploy kontrak, sehingga pergantian jaringan cukup satu tempat.

---

## 7. Struktur Folder Proyek (lengkap)

```
qday-aevum-pay/
├── PRD.md                      # Dokumen kebutuhan produk (Indonesia)
├── ARCHITECTURE.md             # Dokumen arsitektur ini
├── ROADMAP.md                  # Progres per fase + checklist
├── README.md                   # Overview untuk juri (Inggris)
│
├── frontend/                   # Fase 1 — UI/UX (HTML/CSS/JS murni)
│   ├── index.html              # Satu halaman: demo HP interaktif + grid semua layar
│   ├── css/
│   │   └── style.css           # Dark theme modern, responsif
│   ├── js/
│   │   ├── app.js              # Navigasi, state mock, interaksi semua layar
│   │   ├── mock-data.js        # Data contoh realistis (tautan, riwayat, penerima)
│   │   └── config.js           # Konfigurasi jaringan Aevum (diisi Fase 3)
│   └── assets/                 # Ikon/ilustrasi bila ada
│
├── contracts/                  # Fase 2 — Smart contract
│   ├── AevumPay.sol            # Kontrak utama
│   ├── interfaces/
│   │   └── IERC20.sol          # Interface token tUSD8
│   └── test/
│       └── AevumPay.t.sol      # Unit test (split, cap, revoke, edge case)
│
├── scripts/                    # Fase 3 — Deploy & integrasi
│   ├── deploy.js               # Deploy ke Aevum testnet
│   └── verify.md               # Catatan verifikasi source di explorer
│
└── docs/                       # Fase 4 — Materi submit
    ├── demo-script.md          # Naskah demo < 3 menit
    └── submission.md           # Checklist & teks submit DoraHacks
```

---

## 8. Keputusan Teknis & Alasan

| Keputusan | Alasan |
|-----------|--------|
| Tanpa backend server | Semua state on-chain → transparan, mudah diverifikasi juri, tidak ada titik gagal tambahan |
| Frontend HTML/CSS/JS murni (Fase 1) | Cepat dibuat, mudah didemokan, sesuai standar mockup interaktif; tidak perlu build tool |
| Split dalam basis poin (bps) | Presisi persen desimal (mis. 33,33%) tanpa floating point |
| Distribusi atomik dalam 1 transaksi | Pembayar cukup 1x konfirmasi; tidak ada dana menggantung di kontrak |
| Spend cap ditegakkan kontrak | Kriteria juri "safety & controls" — bukan sekadar batasan UI yang bisa dilewati |
| Konfigurasi jaringan terpusat | Detail Aevum (chain ID/RPC) baru final di Fase 3; perubahan cukup 1 file |
| Event lengkap untuk semua aksi | Riwayat & bukti demo bisa dibaca dari explorer tanpa indexer khusus |

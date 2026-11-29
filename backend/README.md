# AevumPay Backend — Indexer/Cache + Notifikasi

Backend Node/Express + SQLite untuk AevumPay. **Peran:** membaca event on-chain dari kontrak `AevumPay.sol` (LinkCreated, PaymentReceived, LinkRevoked, SpendCapUpdated) dan menyimpannya sebagai cache yang cepat dibaca frontend, plus layanan notifikasi pembayaran masuk.

> **Sumber kebenaran tetap on-chain** (sesuai ARCHITECTURE.md). Backend ini tidak memegang dana, tidak punya private key, dan tidak bisa mengubah state kontrak — hanya membaca event.

## Cara menjalankan

```bash
cd backend
npm install
cp .env.example .env   # isi bila kontrak sudah di-deploy; boleh kosong untuk demo
npm run dev            # NODE_ENV=development, port 3001
```

Server jalan di `http://localhost:3001`. Cek: `curl http://localhost:3001/api/health`

### Demo tanpa chain (seed data)

```bash
curl -X POST http://localhost:3001/api/dev/seed
```

Mengisi 3 tautan demo (selaras `frontend-v2/js/mock-data.js`), 15 pembayaran, 2 subscription, dan notifikasi. Hanya aktif saat `NODE_ENV=development`; di production endpoint ini 404.

## Konfigurasi (.env)

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3001` | Port server |
| `NODE_ENV` | `development` | `development` mengaktifkan `POST /api/dev/seed` |
| `DB_PATH` | `./data/aevumpay.db` | File SQLite |
| `AEVUM_RPC_URL` | *(kosong)* | RPC testnet Aevum — kosong = indexer nonaktif |
| `AEVUMPAY_CONTRACT_ADDRESS` | *(kosong)* | Alamat kontrak AevumPay — kosong = indexer nonaktif |
| `INDEXER_START_BLOCK` | *(block terbaru)* | Block awal scan saat DB kosong |
| `INDEXER_POLL_MS` | `15000` | Interval polling event |
| `TOKEN_DECIMALS` | `18` | Desimal tUSD8 |

**Indexer nonaktif bukan error:** bila RPC/alamat kontrak kosong (kontrak belum di-deploy, Fase 3 belum jalan), server tetap jalan normal dan log menampilkan `[indexer] NONAKTIF — ...`. Isi kedua variabel setelah deploy untuk mengaktifkan indexing otomatis (polling `queryFilter`, posisi terakhir disimpan di tabel `indexer_state`).

## Endpoint

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/health` | Status server, status indexer, jumlah data |
| GET | `/api/links?creator=0x...` | Daftar tautan (filter creator opsional; tanpa filter = semua) |
| GET | `/api/links/:id` | Detail tautan + penerima split |
| GET | `/api/links/:id/payments` | Riwayat pembayaran satu tautan |
| GET | `/api/payments?address=0x...` | Pembayaran masuk ke alamat (sebagai penerima split, termasuk `receivedShare`) |
| POST | `/api/notify/subscribe` | Body `{"address":"0x..."}` — daftarkan alamat untuk notifikasi |
| GET | `/api/notifications?address=0x...` | Notifikasi pembayaran masuk untuk alamat |
| POST | `/api/dev/seed` | Data demo (development only) |

Semua nominal dikembalikan dalam dua bentuk: `amount` (satuan manusia, mis. `"100.0"`) dan `amountWei` (string wei). Alamat dinormalisasi lowercase. CORS terbuka untuk frontend lokal (persempit `origin` di `src/app.js` untuk production).

## Struktur

```
backend/
├── src/
│   ├── server.js    # entry point (listen + start indexer)
│   ├── app.js       # Express app (CORS, JSON, routes)
│   ├── routes.js    # semua endpoint REST
│   ├── db.js        # SQLite: skema + helper (upsertLink, recordPayment, ...)
│   ├── indexer.js   # polling event ethers.js → SQLite
│   ├── abi.js       # ABI minimal AevumPay.sol (event + getLink)
│   └── seed.js      # data demo
├── data/            # file .db (dibuat otomatis, tidak di-commit)
├── .env.example
└── package.json
```

## Catatan desain

- **Idempoten:** pembayaran unik per `(tx_hash, log_index)`; menjalankan ulang indexer tidak menggandakan data.
- **Notifikasi:** dibuat saat pembayaran tercatat, untuk penerima split yang sudah subscribe (sebesar jatah split-nya) dan creator yang subscribe. Alamat belum subscribe tidak menerima notifikasi.
- **LinkCreated tanpa judul/penerima:** event kontrak tidak membawa judul & daftar penerima, jadi indexer memanggil `getLink(linkId)` untuk melengkapinya. Bila panggilan gagal, data event tetap disimpan.
- **Keamanan:** tidak ada private key/kredensial di backend; `.env` hanya berisi RPC URL + alamat kontrak (keduanya publik).

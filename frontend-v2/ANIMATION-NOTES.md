# AevumPay — Pemetaan Animasi Referensi → Implementasi

Sumber: video referensi Pandu (`219bed43…c4.mp4`, 15,1 dtk), diekstrak 151 frame @10fps
(`ref-frames/`), dipelajari frame demi frame. Implementasi di `css/style.css` (bagian
"ANIMATION LAYER") + `js/app.js` (layer navigation, send overlay, swipe, success reveal).

Bahasa easing: `cubic-bezier(.32,.72,.24,1)` untuk perpindahan halaman/sheet,
`cubic-bezier(.22,.61,.36,1)` untuk settle/ease-out, `cubic-bezier(.34,1.4–1.56,.64,1)` untuk spring pop.

| # | Animasi di referensi | Implementasi | Durasi / easing |
|---|---|---|---|
| 1 | Transisi antar tab **directional slide**: layar tujuan masuk dari sisi sesuai urutan tab (Recipients di kiri Home, Cards di kanan), layar lama keluar berlawanan arah + parallax & redup (f-015, f-052) | Layer `.scr-layer` digeser `translateX(±100%)→0`, layer lama `translateX(∓26%)` + `brightness(.55)` | 440ms · `.32,.72,.24,1` |
| 2 | Strip kartu warna di kanan Home **mengembang jadi kartu** di layar Cards: kartu masuk dari kanan, sempat bertumpuk/overlap, lalu settle ke posisi tumpukan (f-015→f-016) | `.dcard` keyframe `cardIn`: dari `translate(90px,-26px) scale(.97)` + fade, stagger 70ms/kartu; strip di Home masuk dari kanan (`stripIn`, stagger 60ms) | 550ms · `.22,.61,.36,1` |
| 3 | Sheet putih Transactions naik dari bawah saat Home tampil | `.white-sheet` keyframe `sheetUp` (translateY 56px→0 + fade), baris transaksi fade-up stagger 40ms | 550ms · `.22,.61,.36,1` |
| 4 | Send = **sheet putih naik dari bawah** menutupi ±85% layar, layar belakang meredup (f-068) | `.send-overlay`: sheet `translateY(102%)→0`, backdrop fade, layer belakang `brightness(.5) scale(.97)`; Cancel = turun kembali | naik 450ms · `.32,.72,.24,1`; turun 380ms |
| 5 | Keypad: tombol ditekan → highlight pill abu; digit muncul di nominal | `.key:active` scale .94 + bg gelap; nominal `.num.pop` scale 1.07→1 tiap digit berubah | 90ms / 180ms |
| 6 | Ekspresi kalkulator: "$143×2" operator abu-abu, pill abu "= 286" di bawahnya; **tap pill → ekspresi collapse** jadi "$286" (f-105→f-110) | `.op-g` abu; `.eq-pill` (tap = `collapse-expr`); sesudah collapse avatar penerima pop-in di kanan nominal | pill riseIn 300ms; avatar `popIn` 380ms spring |
| 7 | Lingkaran abu "Swipe right to confirm" di tengah bawah nominal; digeser ke kanan mengikuti jari; nominal **berubah hijau** saat swipe berjalan (f-135) | Thumb lingkaran 56px di tengah track, drag pointer (translateX), label memudar seiring progres, `.send-amt.green` aktif saat progres >12%; lepas sebelum penuh → spring balik | balik 380ms · `.34,1.4,.64,1`; warna 300ms |
| 8 | Sukses: **lingkaran hijau mengembang** dari posisi akhir swipe menutupi layar (f-138), lalu centang tergambar + "$ 286 / Sent to …" naik (f-142) | `.success-overlay` `clip-path: circle(28px at x% y%) → circle(150%)` dari pusat thumb; centang SVG stroke-draw; teks fade-up stagger 150/300/420/540/700ms; tap = fade-out → Home | reveal 650ms · `.22,.61,.36,1`; centang 450ms |
| 9 | Bottom nav: pill putih aktif **bergeser** antar ikon, nav diam saat layar bergeser (f-015) | Nav persisten di luar layer; `.nav-ind` translateX ke tombol aktif | 380ms · `.32,.72,.24,1` |
| 10 | Mikro-animasi: tombol pill, ikon kartu (freeze/limit/gear), toggle, sel penerima, baris transaksi, lonceng | `:active` scale .88–.97; knob toggle spring `.34,1.3,.64,1`; avatar penerima scale .92 | 90–280ms |
| 11 | Entrance layar: judul/saldo/tombol/kartu spending naik berurutan; grid penerima fade-up; kartu Links settle | keyframe `riseIn`/`cellIn`/`cardIn` dengan delay bertahap, hanya di live phone (`.phone-live .scr-layer.enter`) | 400–550ms |
| 12 | Sheet modal (detail tx, spend cap, settings, add recipient) naik dari bawah + backdrop fade | `.sheet` translateY 105%→0 (diperhalus dari 250ms ease polos) | 380ms · `.32,.72,.24,1` |
| 13 | Toast masuk dari bawah | `toastIn` + fade-out saat hilang | 300ms / 220ms |

Catatan:
- `prefers-reduced-motion` dihormati: JS melewati transisi layer/reveal, CSS mematikan animasi.
- Semua interaksi lama tetap berfungsi (terverifikasi via CDP/Playwright):
  kalkulator 143×2 → "= 286" → tap collapse → $286 → swipe → sukses hijau →
  saldo $7,854.43 → $7,568.43, transaksi "Sent to Rani" masuk; Request membuat
  kartu link baru (3→4 kartu) dengan pratinjau split 70/30; toggle/freeze/cap
  tetap jalan; Cancel menutup sheet.
- Bug yang ditemukan & diperbaiki saat verifikasi: reveal lingkaran hijau sempat
  lompat instan (transisi clip-path tidak jalan karena style awal & akhir di-set
  dalam frame yang sama) — diperbaiki dengan forced reflow + double rAF, terbukti
  beranimasi 28px→150% dalam ±650ms (sampling getComputedStyle).

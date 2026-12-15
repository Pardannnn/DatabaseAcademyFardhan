# Lumbung — Belajar Basis Data

**Belajar basis data, satu tabel demi satu tabel.**

Website edukasi database untuk pemula (pelajar SMK). HTML5, CSS3, dan Vanilla JavaScript. Tanpa backend dan tanpa build step.

## Menjalankan secara lokal
Buka `index.html` di browser (semua fitur juga jalan lewat `file://`). Atau jalankan server statis sederhana:

```bash
python3 -m http.server 8000   # lalu buka http://localhost:8000
```

## Publikasi ke GitHub Pages
1. Upload seluruh isi folder `DB/` ke repository GitHub (file `index.html` harus berada di root).
2. Buka **Settings → Pages**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Simpan. Situs aktif di `https://<username>.github.io/<repo>/`.

## Browser yang didukung
Dirancang untuk Chrome/Edge 111+, Firefox 113+, Safari 16.2+. Warna turunan memakai `color-mix()` dengan cadangan warna statis, sehingga browser yang lebih lama tetap menampilkan palet yang sama. Pengujian otomatis hanya dijalankan di Chromium.

## Catatan
- Playground adalah **simulasi JavaScript** di browser, bukan database server sungguhan.
- Progres belajar dan skor terbaik kuis disimpan di `localStorage` (kunci tetap: `db.completedModules` dan `db.quizBest`, jadi progres pengguna lama tidak hilang). Jika penyimpanan diblokir browser, progres tetap berjalan selama halaman terbuka.
- File `.nojekyll` sengaja disertakan agar GitHub Pages menyajikan file apa adanya.
- Font (Bricolage Grotesque, Figtree, IBM Plex Mono) dimuat dari Google Fonts; tanpa internet, situs memakai font sistem sebagai cadangan.

## Struktur
```
DB/
├── index.html  materials.html  playground.html  quiz.html  about.html
├── css/
│   ├── style.css        token desain, tipografi dasar, layout, header, footer (tampilan ponsel)
│   ├── components.css   komponen dan komposisi halaman
│   └── responsive.css   tata letak layar lebar (min-width), hover/pointer, reduced motion
├── js/
│   ├── main.js            dipakai semua halaman: modul, progres, navigasi, pencarian, dialog
│   ├── sql-engine.js      mesin SQL simulasi (beranda dan playground)
│   ├── module-content.js  isi delapan modul (data saja)
│   ├── home.js  materials.js  playground.js  quiz.js   kode khusus tiap halaman
├── assets/ images/ · icons/
└── tests/   pengujian otomatis (lihat tests/README.md)
```

## Sistem desain
- **Warna merek** (tidak berubah): Burgundy `#512B36`, Sand `#E9DFD2`, Rose `#A66B70`, Gold `#C6A77B`, Plum `#292326`. Turunannya (`--paper`, `--ink-soft`, `--edge`, `--gold-wash`, dst.) didefinisikan sekali di `css/style.css`.
- **Gagasan**: buku besar. Garis tipis, angka tabular, dan "stabilo" emas untuk record yang sedang ditunjuk.
- **Skala**: tipe `--fs-*` (fluid), spasi `--sp-1 … --sp-8` (basis 4px), radius `--r-1/2/3` (4/8/12px).
- **Breakpoint**: 600 · 768 · 960 (navigasi desktop, sama dengan `matchMedia` di `main.js`) · 1100.
- Aturan CSS memakai selector satu kelas; urutan berkas yang menentukan cascade. Utilitas spasi (`.mt-sm/.mt-md`) sengaja diletakkan setelah komponen.

## Mengedit konten
| Yang ingin diubah | Lokasi |
|---|---|
| Isi modul (teks, contoh, soal latihan) | `js/module-content.js` |
| Judul, ringkasan, kata kunci modul | `MODULES` di `js/main.js` |
| Pengelompokan modul (3 bagian) | `PARTS` di `js/materials.js` |
| 12 soal kuis | `QUESTIONS` di `js/quiz.js` |
| Header dan footer | disalin di kelima halaman HTML; ubah di semuanya (tes memastikan hasilnya identik) |

## Pengujian
Lihat `tests/README.md`. Ringkas: `node tests/engine.test.js`, `node tests/content.test.js`, `python3 tests/e2e.py`.

# Catatan Upgrade Lumbung

Upgrade menyeluruh dari situs Lumbung yang sudah ada. Identitas (warna, tiga font, tujuan edukasi) tetap; yang berubah adalah komposisi, hierarki, interaksi, konsistensi, aksesibilitas, dan struktur kode. Salinan asli yang bisa dipulihkan: `Lumbung-original-backup.zip` (byte-identik dengan zip yang diunggah; 31 berkasnya diperiksa dengan checksum SHA-256 dan sama dengan pohon asli yang disimpan terpisah).

## 1. Hasil audit awal (versi asli)
Secara teknis versi asli sudah bersih: tanpa error konsol, tanpa overflow horizontal di 320–1440px, tanpa kontrol tanpa nama, tanpa id ganda. Kelemahannya ada di tempat lain:

- **Visual**: tata letak "kartu seragam" (kartu 10–14px di mana-mana, banner burgundy besar di tiap halaman dalam), tanpa momen visual yang mengikat, tanpa irama antar bagian.
- **Bahasa campur** di situs berbahasa Indonesia: "Learning by Doing.", "Take the Quiz →", "Delete", "action", "Learning Objectives", "Mini Quiz", "← Previous", "Module 01", "0 / 8 Modules Completed", "Start Learning →", "Try in SQL Query Simulator →", serta "Search", "Close", "Quiz" di pencarian. Teks statis ("0 dari 8 modul selesai") berganti bahasa setelah JavaScript jalan.
- **Salah ketik hasil ganti-otomatis** di konten: "DBMS (DBMS: Pengelola Database)" dan "Diagram ERD (ERD)" (4 tempat: dua modul, satu soal, satu penjelasan).
- **Aksesibilitas**: batas input hanya ±1,8:1 terhadap latar (WCAG 1.4.11 meminta 3:1); baris tabel dipilih lewat `<tr tabindex>` dan fokus keyboard hilang setiap tabel digambar ulang; `scrollIntoView({behavior:'smooth'})` mengabaikan `prefers-reduced-motion`; `window.confirm` untuk hapus progres.
- **Ponsel**: teks diagram relasi hanya ±6,9px di layar 390px (SVG 560 unit diperkecil ke 0,57×); tombol, chip, dan tautan di bawah 44px.
- **Teknis**: 38 KB JavaScript playground ikut dimuat di beranda hanya untuk kotak query mini; `</div>` berlebih di `index.html`; CSS berisi aturan tambalan di akhir berkas dan kelas mati (`.tile`, `.mv-*`); bobot font mono 600 dipakai tetapi tidak dimuat; README menyebut font yang salah; progres belajar diletakkan di bawah daftar modul; 10 dari 17 SVG tidak terpakai; `about-iso.svg` terpotong oleh `viewBox`-nya sendiri.

## 2. Arah desain
**Buku besar.** Garis tipis dan garis ganda sebagai pemisah, angka tabular, dan "stabilo" emas untuk record yang sedang ditunjuk. Radius terbesar sekarang 12px, bayangan hanya untuk benda yang melayang, tombol dan chip 8px. Tipografi: Bricolage Grotesque untuk judul, Figtree untuk teks, IBM Plex Mono untuk label data. Satu momen animasi terarah (baris tabel hero masuk, lalu stabilo emas menyapu baris terpilih); selebihnya umpan balik halus dan tanpa animasi saat `prefers-reduced-motion`.

## 3. Perubahan visual
- **Beranda**: hero dengan tabel `students` yang bisa ditunjuk (tombol "Kolom = field / Baris = record / Sel = value" menyorot bagian tabel dan menjelaskannya; klik header, baris, atau sel juga bekerja). Empat modul pertama jadi daftar bergaris bernomor. Band burgundy untuk kotak query hidup. Cuplikan kuis memakai gaya kuis lengkap.
- **Halaman dalam**: judul ruled (garis ganda) menggantikan banner burgundy besar.
- **Materi**: delapan modul dikelompokkan jadi tiga bagian (Fondasi data; Menghubungkan tabel; Berbicara dengan database) di kolom margin gaya buku besar. Kartu progres bersegmen (satu segmen per modul) kini di bagian atas, bukan di dasar halaman.
- **Pembaca modul**: sidebar menempel berisi delapan modul, tanda selesai, dan daftar bagian modul yang sedang dibuka (menyorot bagian yang sedang dibaca); kolom baca ±68 karakter; di ponsel jadi deretan chip yang bisa digeser dan otomatis menggulir ke modul aktif.
- **Playground**: pemilih alat ringkas (menggantikan empat kartu besar) dengan tab yang menyatu dengan panel. Tabel dengan bayangan gulir di tepi saat bisa digeser.
- **Kuis**: progres 12 segmen yang berwarna (emas benar, rose salah), huruf pilihan A–D, hasil dengan skor besar, filter pembahasan.
- **About**: cerita nama "Lumbung" jadi blok pertama; ilustrasi isometrik yang sebelumnya tidak terpakai kini tampil penuh.
- Satu header dan footer yang sama di semua halaman; logo kini memakai ikon `favicon.svg` yang sudah ada.

## 4. Perubahan fungsional
Semua fitur lama tetap ada dan terbukti berjalan (bagian 6). Tambahan, semuanya dengan implementasi nyata:
- Tombol header dan hero berubah jadi **"Lanjut modul N"** sesuai progres (dan "Kerjakan kuis" setelah semua modul selesai).
- **Pencarian** menelusuri isi pelajaran (dimuat sekali saat pencarian dibuka), memberi cuplikan konteks, dan bisa dioperasikan dengan panah/Enter/Esc.
- **Daftar bagian modul** di sidebar dengan penyorotan bagian aktif.
- **Kuis**: tautan "Pelajari Modul N" langsung di umpan balik jawaban salah; tombol angka 1–4 untuk memilih jawaban; filter pembahasan "Yang salah".
- **Table Viewer**: panel penjelasan (kartu field/nilai dan kartu record); fokus keyboard tidak lagi hilang setelah memilih.
- **Key Explorer**: pada mode relasi, nilai FK ditulis jelas ("1 → X RPL").
- **Relationship Visualizer**: klik/ketuk menyematkan sorotan (berguna di layar sentuh), kalimat "X RPL terhubung ke: Andi, Citra.", dan diagram digambar ulang dengan tata letak sempit di ponsel (teks tetap terbaca).
- **SQL Query Simulator**: rincian "Cara membaca query ini" per klausa dalam bahasa Indonesia (peringatan bila UPDATE/DELETE tanpa WHERE), baris yang baru/berubah disorot, dan baris terhapus disebutkan.
- Dialog konfirmasi kustom menggantikan `window.confirm`; tombol "Hapus progres" disembunyikan selama belum ada progres.
- Tautan "Baca Modul N: judul" di tiap alat playground.

## 5. Perubahan teknis
- **Berkas**: `js/playground.js` dipecah menjadi `sql-engine.js` (mesin, blok parser dan eksekutor identik per byte dengan aslinya) dan `playground.js` (UI); `js/materials.js` dipecah menjadi `module-content.js` (data) dan `materials.js` (tampilan); `home.js` baru untuk kode khusus beranda. Struktur folder tidak berubah.
- **CSS** ditulis ulang: mobile-first, tiga berkas dengan peran jelas, token di satu tempat, selector satu kelas, tanpa deklarasi ganda dalam konteks media yang sama (diperiksa dengan skrip sekali pakai; yang tersisa hanya pola "daftar bersama + per tingkat" seperti judul h1–h3 dan `code`), cadangan statis untuk setiap warna turunan `color-mix()` (dites sama dengan hasil `color-mix()`).
- **JS**: kunci `localStorage` tidak berubah dan data lama divalidasi (nilai sampah diabaikan); regex penyorot SQL dibuat sekali; listener scroll pasif; `ResizeObserver` hanya memberi `tabindex` pada area geser yang memang meluap; tanpa dependensi baru.
- **Semantik**: satu `h1` per tampilan, tanpa loncat tingkat judul (isi modul memakai `h2`, sebelumnya `h3` tepat setelah `h2`), `translate="no"` untuk nama merek dan kode, `theme-color` mengikuti latar.
- **Aset**: seluruh 17 SVG tetap ada. Satu perubahan: `viewBox` `about-iso.svg` diubah dari tinggi 300 ke 320 agar platform tidak terpotong (gambarnya sama).
- **Konten**: hanya perubahan tercatat. Teks modul 2.287 kata sebelum dan sesudah; 12 soal dan indeks jawaban identik. Perbaikan teks: bahasa campur diindonesiakan, empat salah ketik di atas, "Progress" jadi "Progres" (ejaan baku, sama dengan halaman About asli), tiga ringkasan modul baru untuk daftar (modul 5–8) dan nama tiga bagian, serta "Soal berikutnya" di cuplikan kuis menjadi "Lanjut ke kuis lengkap" karena tautannya memang membuka kuis dari awal.

Ukuran berkas (belum dimampatkan):

| Berkas | Ukuran |
|---|---|
| `css/style.css` | 10.1 KB |
| `css/components.css` | 36.1 KB |
| `css/responsive.css` | 6.4 KB |
| `js/main.js` | 18.9 KB |
| `js/sql-engine.js` | 19.7 KB |
| `js/module-content.js` | 25.8 KB |
| `js/home.js` | 5.0 KB |
| `js/materials.js` | 13.0 KB |
| `js/playground.js` | 25.8 KB |
| `js/quiz.js` | 13.5 KB |

Per halaman (HTML + CSS + JS yang dimuat, gzip), asli → upgrade: beranda 24,7 → 30,2 KB; materi 23,6 → 34,1 KB; playground 25,8 → 37,2 KB; kuis 16,6 → 25,5 KB; about 13,4 → 21,4 KB. Halaman jadi lebih berat 5–11 KB (gzip) sebagai harga fitur baru dan CSS yang diformat terbaca. JS beranda justru turun dari 46,5 ke 43,5 KB walau fiturnya bertambah.

## 6. Hasil pengujian (semua dijalankan di lingkungan ini)
| Pengujian | Hasil |
|---|---|
| Mesin SQL lama vs baru (`tests/engine.test.js`) | 6.100 perintah dijalankan di kedua mesin: hasil dan isi tabel identik pada semua (1.751 sukses, 4.349 hasil error). `explain()` lulus pemeriksaannya. |
| Konten (`tests/content.test.js`) | 8 modul dan 12 soal sama dengan aslinya kecuali edit yang tercatat; indeks jawaban identik. |
| End-to-end di browser (`tests/e2e.py`) | **222 lulus, 0 gagal, dari 222 pemeriksaan.** |
| Audit tata letak, 5 halaman × 5 lebar (320/390/768/1024/1440) | 25 dari 25 bersih: tanpa error konsol, tanpa overflow horizontal, tanpa kontrol tanpa nama, tanpa id ganda, target sentuh ≥ 44px (≥ 24px untuk pointer halus). |
| Performa (`tests/perf.py`, CPU 4× lebih lambat) | CLS 0 di semua halaman; LCP 304–848 ms; total blocking time 0–134 ms. |
| Perbandingan teks asli vs baru | 146 potongan teks asli tidak persis sama; semuanya dijelaskan oleh perubahan yang disengaja di atas (panah jadi ikon, bahasa Inggris jadi Indonesia, ringkasan modul, strukturisasi blok sintaks). Tidak ada teks edukasi yang hilang. |
| `copy-lint` (skill design-taste-frontend) | 0 kegagalan. Satu peringatan adalah salah deteksi (angka data contoh di tabel hero dibaca sebagai deretan statistik). |

Cakupan E2E: Navigation: header, footer, links, Mobile navigation, Site search, Home page, Materials: list, reader, progress, Playground: tool switcher, Playground: Table Viewer, Playground: Key Explorer, Playground: Relationship Visualizer, Playground: SQL Query Simulator, Quiz, Accessibility: structure, focus, contrast, motion, Responsive: no sideways scroll in any state, 320 to 1440px, Project: consistency, tokens, requests, file:// use.

## 7. Batasan dan yang belum diuji
- **Font**: Google Fonts tidak terjangkau dari lingkungan ini, jadi semua tangkapan layar dan tes memakai font cadangan sistem. Bentuk huruf Bricolage Grotesque/Figtree dan lebar pemenggalan baris di produksi belum terverifikasi secara visual; mohon dilihat sekali di browser dengan internet. Menyimpan font sendiri (menghapus ketergantungan eksternal) belum dilakukan karena butuh berkas font dan persetujuan.
- **Browser**: hanya Chromium (Playwright). Firefox, Safari, dan perangkat sentuh sungguhan belum diuji. Pembaca layar (NVDA, VoiceOver, TalkBack) tidak diuji manual; `axe-core` tidak tersedia tanpa internet, sehingga pemeriksaan aksesibilitas otomatis adalah tes buatan sendiri (struktur judul, nama kontrol, cincin fokus, kontras, ukuran target, reduced motion).
- **Alat skill yang tidak bisa jalan di sini**: pemeriksa berbasis browser dari `design-taste-frontend` (`perf.mjs`, `consistency.mjs`, `gate.mjs`) butuh Chrome penuh, sedangkan sandbox hanya punya Chromium headless-shell. Sebagai gantinya dipakai `tests/perf.py` dan `tests/e2e.py`. Dari `vercel-react-best-practices` dan `vercel-composition-patterns` hanya prinsip yang relevan yang dipakai (tanpa memigrasi ke React).
- Pemilihan baris/kolom tertentu di tabel hero beranda hanya lewat pointer (pengguna keyboard mendapat konsepnya lewat tiga tombol; Table Viewer menyediakan eksplorasi penuh lewat keyboard).
- Pencarian dan dialog konfirmasi memakai `<dialog>`; di browser tanpa dukungan, tombol cari disembunyikan dan konfirmasi memakai `window.confirm`.
- Header dan footer masih disalin di lima HTML (tanpa build step, sesuai arsitektur asli); `tests/e2e.py` memastikan kelimanya identik.

## 8. Memulihkan versi asli
Ekstrak `Lumbung-original-backup.zip`. Berkas aslinya tidak diubah selama pengerjaan.

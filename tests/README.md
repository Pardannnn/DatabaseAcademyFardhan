# Pengujian Lumbung

Tidak ada dependensi proyek. Alat uji hanya dipakai saat pengembangan.

| Berkas | Apa yang diuji | Cara menjalankan |
|---|---|---|
| `engine.test.js` | Mesin SQL baru (`js/sql-engine.js`) dibandingkan dengan mesin asli (`fixtures/original/playground.js`): tiap perintah dijalankan di keduanya, hasil dan isi tabel harus sama persis. Memuat 6.100 perintah (contoh UI, kasus error, dan fuzz acak yang bisa diulang). Juga memeriksa `explain()`. | `node tests/engine.test.js` |
| `content.test.js` | Delapan modul dan 12 soal kuis sama dengan aslinya, kecuali daftar edit yang tertulis di dalam berkas tes (`EDITS`, `QEDITS`). | `node tests/content.test.js` |
| `e2e.py` | Semua alur pengguna di browser sungguhan (Playwright, Chromium): navigasi, menu mobile, pencarian, beranda, materi dan progres, empat alat playground, kuis, aksesibilitas (struktur, nama kontrol, cincin fokus, kontras WCAG AA di banyak kondisi, reduced motion), tanpa overflow horizontal di 320–1440px, konsistensi header/footer, fallback warna, dan penggunaan lewat `file://`. | `python3 tests/e2e.py` (opsi `--shots DIR` menyimpan tangkapan layar) |
| `perf.py` | FCP, LCP, CLS, dan blocking time per halaman (CPU diperlambat 4×). | `python3 tests/perf.py` |

Untuk `e2e.py` dan `perf.py`: `python3 -m pip install playwright && python3 -m playwright install chromium`.

`fixtures/original/` berisi salinan tiga berkas JS versi sebelum upgrade, hanya sebagai pembanding.

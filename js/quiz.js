/* ==========================================================
   DB. — quiz.js
   One-question-at-a-time multiple choice quiz (12 questions, 8 modules)
   ========================================================== */
(function () {
  'use strict';
  const root = document.getElementById('quiz-app');
  if (!root) return;

  const QUESTIONS = [
    { module: 1, q: 'Apa pengertian database yang paling tepat?',
      options: ['Aplikasi untuk membuat dokumen', 'Kumpulan data yang terorganisir dan tersimpan secara terstruktur', 'Perangkat keras untuk menyimpan data sementara', 'Jaringan untuk menghubungkan banyak komputer'], answer: 1,
      explain: 'Database adalah kumpulan data yang diorganisir sehingga mudah disimpan, dicari, diperbarui, dan dikelola.' },
    { module: 1, q: 'Apa keuntungan utama database dibanding menyimpan data di banyak file terpisah?',
      options: ['Mengurangi pengulangan data dan menjaga konsistensi', 'Membuat data tidak bisa diubah', 'Membuat komputer berjalan lebih cepat', 'Menghilangkan kebutuhan akan backup'], answer: 0,
      explain: 'Database mengurangi redundansi (data ganda) dan menjaga konsistensi, sehingga perubahan cukup dilakukan di satu tempat.' },
    { module: 2, q: 'Perangkat lunak yang digunakan untuk membuat dan mengelola database disebut…',
      options: ['Browser', 'Compiler', 'DBMS', 'Text editor'], answer: 2,
      explain: 'DBMS (Database Management System) mengelola penyimpanan, pengambilan, perubahan, dan keamanan data. Contohnya MySQL dan PostgreSQL.' },
    { module: 3, q: 'Pada tabel, kolom yang menyimpan satu jenis data, misalnya name atau class, disebut…',
      options: ['Record', 'Field', 'Query', 'Relasi'], answer: 1,
      explain: 'Field (kolom) menyimpan satu jenis atribut untuk semua record, misalnya seluruh nama siswa.' },
    { module: 3, q: 'Satu baris pada tabel Students yang berisi data lengkap satu siswa disebut…',
      options: ['Field', 'Primary Key', 'Record', 'Tabel'], answer: 2,
      explain: 'Record (baris) adalah kumpulan nilai lengkap tentang satu entitas, misalnya satu siswa.' },
    { module: 4, q: 'Apa fungsi utama Primary Key?',
      options: ['Menghubungkan database ke internet', 'Menghapus data duplikat secara otomatis', 'Mengidentifikasi setiap record secara unik', 'Mengurutkan data dari kecil ke besar'], answer: 2,
      explain: 'Primary Key bernilai unik dan tidak boleh kosong, sehingga setiap record dapat dibedakan dari record lain.' },
    { module: 4, q: 'Foreign Key digunakan untuk…',
      options: ['Mengenkripsi data', 'Menghubungkan tabel dengan merujuk Primary Key tabel lain', 'Mengganti nama tabel', 'Menghapus seluruh isi tabel'], answer: 1,
      explain: 'Foreign Key menyimpan nilai Primary Key dari tabel lain, sehingga dua tabel dapat saling terhubung.' },
    { module: 5, q: 'Satu kelas memiliki banyak siswa, tetapi setiap siswa hanya berada di satu kelas. Ini adalah relasi…',
      options: ['One-to-One', 'Many-to-Many', 'One-to-Many', 'Tidak ada relasi'], answer: 2,
      explain: 'Satu record di tabel classes terhubung ke banyak record di tabel students. Itu relasi One-to-Many.' },
    { module: 5, q: 'Agar relasi Many-to-Many dapat dibuat di database relasional, kita membutuhkan…',
      options: ['Tabel penghubung (junction table)', 'Dua Primary Key dalam satu field', 'Field bertipe teks panjang', 'Database kedua'], answer: 0,
      explain: 'Tabel penghubung, misalnya enrollments, memecah relasi Many-to-Many menjadi dua relasi One-to-Many.' },
    { module: 6, q: 'Apa kegunaan Entity Relationship Diagram (ERD)?',
      options: ['Menjalankan query SQL', 'Menggambarkan rancangan entitas, atribut, dan relasi database', 'Membuat salinan cadangan database', 'Mempercepat koneksi internet'], answer: 1,
      explain: 'ERD adalah gambar rancangan database sebelum tabel dibuat, berisi entitas, atribut, relasi, dan kardinalitas.' },
    { module: 7, q: 'SQL adalah singkatan dari…',
      options: ['Simple Question List', 'Structured Query Language', 'System Quality Level', 'Standard Queue Logic'], answer: 1,
      explain: 'SQL (Structured Query Language) adalah bahasa standar untuk berinteraksi dengan database relasional.' },
    { module: 8, q: 'Apa yang terjadi jika kamu menjalankan DELETE FROM students; tanpa WHERE?',
      options: ['Tidak ada yang terjadi', 'Hanya record pertama yang dihapus', 'Semua record di tabel students terhapus', 'Database akan menolak perintah tersebut'], answer: 2,
      explain: 'Tanpa WHERE, kondisi tidak membatasi apa pun sehingga seluruh record ikut terhapus. Selalu periksa WHERE sebelum DELETE atau UPDATE.' }
  ];

  const TITLES = ['Introduction to Database', 'Database Management System', 'Tables, Records & Fields', 'Primary Key & Foreign Key', 'Database Relationships', 'Entity Relationship Diagram', 'SQL Fundamentals', 'Basic SQL Operations'];
  const BEST_KEY = 'db.quizBest';
  const total = QUESTIONS.length;
  let current = 0;
  let answers = new Array(total).fill(null);
  let finished = false;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const readBest = () => { try { const v = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(v) && v > 0 ? v : null; } catch (e) { return null; } };
  const writeBest = n => { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) { /* ignore */ } };
  const score = () => answers.reduce((s, a, i) => s + (a === QUESTIONS[i].answer ? 1 : 0), 0);

  /* Build the current question once. Answering updates it in place (see showAnswerState),
     so the feedback area stays in the page and screen readers announce it. */
  function renderQuestion(focusTitle) {
    const q = QUESTIONS[current];
    const last = current === total - 1;
    const opts = q.options.map((text, i) =>
      `<button class="option" type="button" data-i="${i}"><span class="dot"></span>${esc(text)}</button>`).join('');
    root.innerHTML = `
      <div class="quiz-top">
        <span>${current + 1} / ${total}</span>
        <div class="progress" role="progressbar" aria-label="Progress kuis" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${current + 1}"><span style="width:${((current + 1) / total) * 100}%"></span></div>
      </div>
      <h2 class="q-title" id="q-title" tabindex="-1">${esc(q.q)}</h2>
      <div class="options" role="group" aria-labelledby="q-title">${opts}</div>
      <div class="feedback" id="q-feedback" role="status"></div>
      <div class="quiz-actions">
        <button class="btn btn-outline" type="button" data-prev ${current === 0 ? 'disabled' : ''}>← Previous</button>
        <button class="btn" type="button" data-next aria-describedby="q-feedback" disabled>${last ? 'Finish' : 'Next →'}</button>
      </div>`;
    showAnswerState();
    if (focusTitle) root.querySelector('#q-title').focus({ preventScroll: true });
  }

  /* Shows colors, marks, and feedback for the current question if it has been answered. */
  function showAnswerState() {
    const q = QUESTIONS[current];
    const picked = answers[current];
    const answered = picked !== null;
    root.querySelectorAll('.option').forEach((btn, i) => {
      btn.setAttribute('aria-disabled', String(answered));
      btn.classList.toggle('is-correct', answered && i === q.answer);
      btn.classList.toggle('is-wrong', answered && i === picked && i !== q.answer);
      btn.querySelector('.dot').textContent = !answered ? '' : i === q.answer ? '✓' : i === picked ? '✕' : '';
    });
    const fb = root.querySelector('#q-feedback');
    if (answered) {
      const ok = picked === q.answer;
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = `<strong>${ok ? 'Benar!' : 'Belum tepat.'}</strong>${esc(q.explain)}`;
    } else {
      fb.className = 'feedback';
      fb.textContent = '';
    }
    root.querySelector('[data-next]').disabled = !answered;
  }

  function renderResult() {
    const s = score();
    const prevBest = readBest();
    if (prevBest === null || s > prevBest) writeBest(s);
    const best = Math.max(s, prevBest || 0);
    const msg = s >= 10 ? 'Luar biasa! Pemahaman database dasarmu sudah kuat.'
      : s >= 7 ? 'Bagus! Sebagian besar konsep sudah kamu kuasai.'
      : 'Terus berlatih! Pelajari ulang modul yang ditandai di bawah, lalu coba lagi.';
    const weak = [...new Set(QUESTIONS.filter((q, i) => answers[i] !== q.answer).map(q => q.module))];
    const weakHtml = weak.length
      ? `<p><strong>Pelajari ulang:</strong> ${weak.map(m => `<a href="materials.html#module-${m}">Module ${String(m).padStart(2, '0')} ${esc(TITLES[m - 1])}</a>`).join(', ')}.</p>`
      : '<p>Semua jawabanmu benar. Lanjutkan dengan mencoba SQL Query Simulator di Playground.</p>';
    const items = QUESTIONS.map((q, i) => {
      const ok = answers[i] === q.answer;
      return `<li class="${ok ? 'is-ok' : 'is-no'}">
        <h3>${i + 1}. ${esc(q.q)}</h3>
        <p>${ok ? '✓ Jawabanmu benar:' : '✕ Jawabanmu: ' + esc(q.options[answers[i]]) + '<br>Jawaban yang benar:'} <strong>${esc(q.options[q.answer])}</strong></p>
        <p>${esc(q.explain)}</p>
        <a href="materials.html#module-${q.module}">Buka Module ${String(q.module).padStart(2, '0')}</a></li>`;
    }).join('');
    root.innerHTML = `
      <div class="score-box">
        <p class="table-caption">Skor akhir</p>
        <div class="score-num" id="score-num" tabindex="-1">${s}<small> / ${total}</small></div>
        <p>${msg}</p>
        <p class="disclaimer">Skor terbaikmu di browser ini: ${best} / ${total}</p>
        <div class="btn-row btn-row-center"><button class="btn" type="button" data-restart>Try Again</button><a class="btn btn-outline" href="materials.html">Review Modules</a></div>
      </div>
      ${weakHtml}
      <h2 class="review-title">Pembahasan</h2>
      <ol class="review">${items}</ol>`;
    root.querySelector('#score-num').focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }

  root.addEventListener('click', e => {
    const opt = e.target.closest('.option');
    if (opt && !finished) {
      if (answers[current] !== null) return; // each question can be answered once
      answers[current] = Number(opt.dataset.i);
      showAnswerState();
      root.querySelector('[data-next]').focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('[data-prev]') && current > 0) { current--; renderQuestion(true); return; }
    if (e.target.closest('[data-next]')) {
      if (answers[current] === null) return;
      if (current === total - 1) { finished = true; renderResult(); }
      else { current++; renderQuestion(true); }
      return;
    }
    if (e.target.closest('[data-restart]')) {
      current = 0; answers = new Array(total).fill(null); finished = false;
      renderQuestion(true);
      root.scrollIntoView({ block: 'start' });
    }
  });

  renderQuestion(false);
})();

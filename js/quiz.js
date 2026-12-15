/* ==========================================================
   Lumbung — quiz.js
   One-question-at-a-time multiple choice quiz (12 questions, 8 modules).
   The questions and their answer indices are unchanged from the
   original (two copy glitches in the text were fixed).
   ========================================================== */
(function () {
  'use strict';
  const root = document.getElementById('quiz-app');
  if (!root) return;
  const { ICONS, esc, pad2, MODULES } = window.DB;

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
    { module: 6, q: 'Apa kegunaan ERD (Entity Relationship Diagram)?',
      options: ['Menjalankan query SQL', 'Menggambarkan rancangan entitas, atribut, dan relasi database', 'Membuat salinan cadangan database', 'Mempercepat koneksi internet'], answer: 1,
      explain: 'ERD adalah gambar rancangan database sebelum tabel dibuat, berisi entitas, atribut, relasi, dan kardinalitas.' },
    { module: 7, q: 'SQL adalah singkatan dari…',
      options: ['Simple Question List', 'Structured Query Language', 'System Quality Level', 'Standard Queue Logic'], answer: 1,
      explain: 'SQL (Structured Query Language) adalah bahasa standar untuk berinteraksi dengan database relasional.' },
    { module: 8, q: 'Apa yang terjadi jika kamu menjalankan DELETE FROM students; tanpa WHERE?',
      options: ['Tidak ada yang terjadi', 'Hanya record pertama yang dihapus', 'Semua record di tabel students terhapus', 'Database akan menolak perintah tersebut'], answer: 2,
      explain: 'Tanpa WHERE, kondisi tidak membatasi apa pun sehingga seluruh record ikut terhapus. Selalu periksa WHERE sebelum DELETE atau UPDATE.' }
  ];

  const TITLES = MODULES.map(m => m.title);
  const BEST_KEY = 'db.quizBest';
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const total = QUESTIONS.length;
  let current = 0;
  let answers = new Array(total).fill(null);
  let finished = false;
  let filter = 'all';

  const readBest = () => { try { const v = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(v) && v > 0 ? v : null; } catch (e) { return null; } };
  const writeBest = n => { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) { /* ignore */ } };
  const score = () => answers.reduce((s, a, i) => s + (a === QUESTIONS[i].answer ? 1 : 0), 0);
  const modTitle = m => `Modul ${pad2(m)}: ${TITLES[m - 1]}`;
  /* One segment per question: gold = right, rose = wrong, outlined = the one you are on */
  const segState = i => (answers[i] === null ? (i === current && !finished ? 'is-current' : '') : answers[i] === QUESTIONS[i].answer ? 'is-ok' : 'is-bad');
  const segments = () => QUESTIONS.map((q, i) => `<span class="${segState(i)}"></span>`).join('');

  /* Build the current question once. Answering updates it in place (see showAnswerState),
     so the feedback area stays in the page and screen readers announce it. */
  function renderQuestion(focusTitle) {
    const q = QUESTIONS[current];
    const last = current === total - 1;
    const opts = q.options.map((text, i) =>
      `<button class="option" type="button" data-i="${i}"><span class="option-key" aria-hidden="true">${LETTERS[i]}</span><span>${esc(text)}</span></button>`).join('');
    root.innerHTML = `
      <div class="quiz-top">
        <p class="quiz-count">Soal ${current + 1} dari ${total}</p>
        <div class="meter" id="quiz-meter" role="progressbar" aria-label="Progres kuis" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${current + 1}" aria-valuetext="Soal ${current + 1} dari ${total}">${segments()}</div>
      </div>
      <h2 class="q-title" id="q-title" tabindex="-1">${esc(q.q)}</h2>
      <div class="options" role="group" aria-labelledby="q-title">${opts}</div>
      <div class="feedback" id="q-feedback" role="status"></div>
      <div class="quiz-actions">
        <button class="btn btn-outline" type="button" data-prev ${current === 0 ? 'disabled' : ''}>Sebelumnya</button>
        <button class="btn" type="button" data-next aria-describedby="q-feedback" disabled>${last ? 'Lihat hasil' : 'Berikutnya'}</button>
      </div>
      <p class="quiz-hint">Tekan 1 sampai ${q.options.length} untuk memilih jawaban.</p>`;
    showAnswerState();
    if (focusTitle) {
      root.querySelector('#q-title').focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    }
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
      btn.querySelector('.option-key').innerHTML = !answered ? LETTERS[i] : i === q.answer ? ICONS.check : i === picked ? ICONS.cross : LETTERS[i];
      const old = btn.querySelector('.sr-only');
      if (old) old.remove();
      if (answered && (i === q.answer || i === picked)) {
        const s = document.createElement('span');
        s.className = 'sr-only';
        s.textContent = i === q.answer ? ' (jawaban benar)' : ' (jawabanmu, kurang tepat)';
        btn.appendChild(s);
      }
    });
    const fb = root.querySelector('#q-feedback');
    if (answered) {
      const ok = picked === q.answer;
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = `<strong>${ok ? 'Benar!' : 'Belum tepat.'}</strong><p>${esc(q.explain)}</p>` +
        (ok ? '' : `<a class="text-link" href="materials.html#module-${q.module}">Pelajari ${esc(modTitle(q.module))}</a>`);
    } else {
      fb.className = 'feedback';
      fb.textContent = '';
    }
    root.querySelectorAll('#quiz-meter span').forEach((s, i) => { s.className = segState(i); });
    root.querySelector('[data-next]').disabled = !answered;
  }

  function reviewItems() {
    return QUESTIONS.map((q, i) => {
      const ok = answers[i] === q.answer;
      const mark = ok ? `<span class="status status-done">${ICONS.check}Benar</span>` : `<span class="status">${ICONS.cross}Salah</span>`;
      return `<li class="${ok ? 'is-ok' : 'is-no'}"${filter === 'wrong' && ok ? ' hidden' : ''}>
        <h3>${i + 1}. ${esc(q.q)}</h3>
        <p>${mark}</p>
        <p>${ok ? 'Jawabanmu benar:' : 'Jawabanmu: ' + esc(q.options[answers[i]]) + '<br>Jawaban yang benar:'} <strong>${esc(q.options[q.answer])}</strong></p>
        <p>${esc(q.explain)}</p>
        <a class="text-link" href="materials.html#module-${q.module}">Buka ${esc(modTitle(q.module))}</a></li>`;
    }).join('');
  }

  function renderResult() {
    const s = score();
    const prevBest = readBest();
    if (prevBest === null || s > prevBest) writeBest(s);
    const best = Math.max(s, prevBest || 0);
    const msg = s >= 10 ? 'Luar biasa! Pemahaman database dasarmu sudah kuat.'
      : s >= 7 ? 'Bagus! Sebagian besar konsep sudah kamu kuasai.'
      : 'Terus berlatih! Pelajari ulang modul yang ditandai di bawah, lalu coba lagi.';
    const wrong = QUESTIONS.filter((q, i) => answers[i] !== q.answer).length;
    const weak = [...new Set(QUESTIONS.filter((q, i) => answers[i] !== q.answer).map(q => q.module))];
    const weakHtml = weak.length
      ? `<p><strong>Pelajari ulang:</strong> ${weak.map(m => `<a class="text-link" href="materials.html#module-${m}">${esc(modTitle(m))}</a>`).join(', ')}.</p>`
      : '<p>Semua jawabanmu benar. Lanjutkan dengan mencoba simulator SQL di halaman <a class="text-link" href="playground.html#sql-simulator">Coba Langsung</a>.</p>';
    const filters = wrong
      ? `<div class="chip-row" role="group" aria-label="Filter pembahasan"><button class="chip" type="button" data-filter="all" aria-pressed="${filter === 'all'}">Semua soal</button><button class="chip" type="button" data-filter="wrong" aria-pressed="${filter === 'wrong'}">Yang salah (${wrong})</button></div>`
      : '';
    root.innerHTML = `
      <div class="score-box">
        <p class="table-caption">Skor akhir</p>
        <div class="score-num" id="score-num" tabindex="-1">${s}<small> / ${total}</small></div>
        <div class="meter" aria-hidden="true">${segments()}</div>
        <p>${msg}</p>
        <p class="disclaimer">Skor terbaikmu di browser ini: ${best} / ${total}</p>
        <div class="btn-row btn-row-center"><button class="btn" type="button" data-restart>Ulangi kuis</button><a class="btn btn-outline" href="materials.html">Buka materi</a></div>
      </div>
      <div class="weak">${weakHtml}</div>
      <div class="review-head"><h2 class="review-title">Pembahasan</h2>${filters}</div>
      <ol class="review">${reviewItems()}</ol>`;
    root.querySelector('#score-num').focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }

  function choose(i) {
    if (finished || answers[current] !== null || i < 0 || i >= QUESTIONS[current].options.length) return;
    answers[current] = i;
    showAnswerState();
    root.querySelector('[data-next]').focus({ preventScroll: true });
  }

  root.addEventListener('click', e => {
    const opt = e.target.closest('.option');
    if (opt && !finished) { choose(Number(opt.dataset.i)); return; }   // each question can be answered once
    if (e.target.closest('[data-prev]') && current > 0) { current--; renderQuestion(true); return; }
    if (e.target.closest('[data-next]')) {
      if (answers[current] === null) return;
      if (current === total - 1) { finished = true; filter = 'all'; renderResult(); }
      else { current++; renderQuestion(true); }
      return;
    }
    const f = e.target.closest('[data-filter]');
    if (f) {
      filter = f.dataset.filter;
      root.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === f)));
      root.querySelector('.review').innerHTML = reviewItems();
      return;
    }
    if (e.target.closest('[data-restart]')) {
      current = 0; answers = new Array(total).fill(null); finished = false;
      renderQuestion(true);
      root.scrollIntoView({ block: 'start' });
    }
  });

  /* Keyboard shortcut: press 1-4 to pick an answer (ignored while typing or when a dialog is open) */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || finished || document.querySelector('dialog[open]')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (/^[1-9]$/.test(e.key)) choose(Number(e.key) - 1);
  });

  renderQuestion(false);
})();

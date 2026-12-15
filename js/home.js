/* ==========================================================
   Lumbung — home.js
   Home page only: the interactive hero table, the mini query box,
   and the one-question quiz preview.
   Needs main.js (window.DB) and sql-engine.js (window.DBSql).
   ========================================================== */
(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const { ICONS, pad2, showSqlResult } = window.DB;

  /* ---------- Hero: point at a column, a row, or a cell ---------- */
  function initSpecimen() {
    const root = $('[data-specimen]');
    if (!root) return;
    const table = $('table', root), note = $('[data-specimen-note]', root);
    const chips = root.querySelectorAll('[data-mode]');
    const heads = [...table.tHead.rows[0].cells], rows = [...table.tBodies[0].rows];
    const FIELDS = ['id', 'name', 'class', 'age'];
    const state = { mode: 'record', row: 1, col: 1 };

    function apply() {
      heads.forEach(h => h.classList.remove('is-hl'));
      rows.forEach(tr => [...tr.cells].forEach(td => td.classList.remove('is-hl')));
      const cells = rows[state.row].cells, id = cells[0].textContent;
      let html;
      if (state.mode === 'field') {
        heads[state.col].classList.add('is-hl');
        rows.forEach(tr => tr.cells[state.col].classList.add('is-hl'));
        html = `<strong>Kolom = field.</strong> Menyimpan satu jenis data untuk semua siswa, misalnya ${FIELDS[state.col]}.`;
      } else if (state.mode === 'record') {
        [...cells].forEach(td => td.classList.add('is-hl'));
        html = `<strong>Baris = record.</strong> Satu data lengkap tentang satu siswa: id ${id}, ${cells[1].textContent}, ${cells[2].textContent}, ${cells[3].textContent}.`;
      } else {
        cells[state.col].classList.add('is-hl');
        html = `<strong>Sel = value.</strong> Isi di titik temu field ${FIELDS[state.col]} dan record ${id}: ${cells[state.col].textContent}.`;
      }
      note.innerHTML = html;
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.mode === state.mode)));
    }
    const endIntro = () => root.removeAttribute('data-intro');
    window.setTimeout(endIntro, 1800);
    root.addEventListener('pointerdown', endIntro);
    root.addEventListener('keydown', endIntro);

    chips.forEach(c => c.addEventListener('click', () => { state.mode = c.dataset.mode; apply(); }));
    // Pointer shortcut: header = that field, body cell = that record / cell / field (depending on the mode)
    table.addEventListener('click', e => {
      const cell = e.target.closest('th, td');
      if (!cell) return;
      const col = cell.cellIndex;
      if (cell.tagName === 'TH') { state.mode = 'field'; state.col = col; }
      else {
        state.col = col;
        state.row = cell.parentElement.sectionRowIndex;
        if (state.mode === 'field') state.col = col;
      }
      apply();
    });
    apply();
  }

  /* ---------- Mini query box ---------- */
  function initMiniSql() {
    const box = $('[data-mini-sql]');
    if (!box || !window.DBSql) return;
    const input = $('textarea', box), msg = $('[data-mini-msg]', box), table = $('[data-mini-result]', box);
    const run = () => showSqlResult(window.DBSql.run(input.value), msg, table);
    $('[data-mini-run]', box).addEventListener('click', run);
    input.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    run();
  }

  /* ---------- Quiz preview ---------- */
  function initQuizPreview() {
    const root = $('[data-quiz-preview]');
    if (!root) return;
    const buttons = root.querySelectorAll('.option');
    const fb = $('.feedback', root), next = $('[data-preview-next]', root);
    const note = (text) => { const s = document.createElement('span'); s.className = 'sr-only'; s.textContent = text; return s; };
    let done = false;
    buttons.forEach(btn => btn.addEventListener('click', () => {
      if (done) return;
      done = true;
      const right = btn.hasAttribute('data-correct');
      buttons.forEach(b => {
        b.setAttribute('aria-disabled', 'true');
        const key = $('.option-key', b);
        if (b.hasAttribute('data-correct')) { b.classList.add('is-correct'); key.innerHTML = ICONS.check; b.append(note(' (jawaban benar)')); }
        else if (b === btn) { b.classList.add('is-wrong'); key.innerHTML = ICONS.cross; b.append(note(' (jawabanmu, kurang tepat)')); }
      });
      fb.className = 'feedback ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right
        ? '<strong>Benar!</strong><p>Primary Key memberi identitas unik pada setiap record, sehingga setiap baris dapat dibedakan.</p>'
        : '<strong>Belum tepat.</strong><p>Jawaban yang benar adalah “Mengidentifikasi setiap record secara unik”. Primary Key membuat setiap baris dapat dibedakan dari baris lainnya.</p>';
      fb.insertAdjacentHTML('beforeend', `<a class="text-link" href="materials.html#module-4">Baca Modul ${pad2(4)}</a>`);
      next.hidden = false;
    }));
  }

  initSpecimen();
  initMiniSql();
  initQuizPreview();
})();

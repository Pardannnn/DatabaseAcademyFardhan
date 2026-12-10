/* ==========================================================
   DB. — main.js
   Shared behaviour: module metadata, progress store, mobile nav,
   site search, and the home-page quiz preview.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Module metadata (single source of truth for titles) ---------- */
  const MODULES = [
    { id: 1, title: 'Introduction to Database', summary: 'Mengenal konsep database.', keywords: 'data informasi database pengertian manfaat' },
    { id: 2, title: 'Database Management System', summary: 'Memahami peran DBMS.', keywords: 'dbms mysql postgresql sqlite software pengelola' },
    { id: 3, title: 'Tables, Records & Fields', summary: 'Struktur penyimpanan data.', keywords: 'tabel record field kolom baris tipe data' },
    { id: 4, title: 'Primary Key & Foreign Key', summary: 'Kunci identifikasi data.', keywords: 'primary key foreign key kunci unik referensi' },
    { id: 5, title: 'Database Relationships', summary: 'Hubungan antartabel.', keywords: 'relasi one-to-one one-to-many many-to-many junction' },
    { id: 6, title: 'Entity Relationship Diagram', summary: 'Diagram rancangan database.', keywords: 'erd entitas atribut kardinalitas diagram' },
    { id: 7, title: 'SQL Fundamentals', summary: 'Dasar bahasa SQL.', keywords: 'sql ddl dml create table sintaks' },
    { id: 8, title: 'Basic SQL Operations', summary: 'Operasi dasar SQL.', keywords: 'select insert update delete where order by crud' }
  ];

  /* ---------- Progress store (localStorage, fails safely) ---------- */
  const STORAGE_KEY = 'db.completedModules';
  let memory = []; // used when localStorage is blocked (private mode, strict browser settings)
  const Progress = {
    get() {
      let list = memory;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw !== null) list = JSON.parse(raw);
      } catch (e) { /* storage blocked or data corrupt: fall back to memory */ }
      if (!Array.isArray(list)) return [];
      // keep only valid, unique module numbers (protects against edited/corrupt data)
      return [...new Set(list.filter(n => Number.isInteger(n) && n >= 1 && n <= MODULES.length))];
    },
    save(list) {
      memory = list;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* storage unavailable */ }
    },
    has(id) { return this.get().includes(id); },
    toggle(id) {
      const list = this.get();
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1); else list.push(id);
      this.save(list);
      return i < 0;
    },
    reset() { this.save([]); }
  };
  /* Wide tables and code blocks scroll sideways on small screens: make them keyboard-reachable. */
  function makeScrollable(scope) {
    (scope || document).querySelectorAll('.table-scroll, .code-block').forEach(el => { el.tabIndex = 0; });
  }
  window.DB = { MODULES, Progress, makeScrollable };

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('primary-nav');
    if (!toggle || !menu) return;
    const setOpen = open => {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    const desktop = window.matchMedia('(min-width: 861px)');
    const closeOnDesktop = () => setOpen(false);
    if (desktop.addEventListener) desktop.addEventListener('change', closeOnDesktop);
    else if (desktop.addListener) desktop.addListener(closeOnDesktop); // older Safari
  }

  /* ---------- Site search ---------- */
  function initSearch() {
    const triggers = document.querySelectorAll('[data-search-open]');
    if (!triggers.length) return;
    if (typeof HTMLDialogElement === 'undefined') { triggers.forEach(t => { t.hidden = true; }); return; }

    const INDEX = [
      { t: 'Home', d: 'Halaman utama DB.', u: 'index.html', k: 'beranda utama' },
      { t: 'Learn — All Modules', d: 'Daftar delapan modul pembelajaran', u: 'materials.html', k: 'materi belajar modul' },
      ...MODULES.map(m => ({ t: `${String(m.id).padStart(2, '0')} ${m.title}`, d: m.summary, u: `materials.html#module-${m.id}`, k: m.keywords })),
      { t: 'Playground', d: 'Empat simulasi interaktif', u: 'playground.html', k: 'simulasi latihan tools' },
      { t: 'Table Viewer', d: 'Lihat field dan record, tambah atau hapus data contoh', u: 'playground.html#table-viewer', k: 'tabel field record students' },
      { t: 'Key Explorer', d: 'Primary Key dan Foreign Key pada dua tabel', u: 'playground.html#key-explorer', k: 'primary key foreign key kunci' },
      { t: 'Relationship Visualizer', d: 'Diagram one-to-one, one-to-many, many-to-many', u: 'playground.html#relationship-visualizer', k: 'relasi diagram hubungan' },
      { t: 'SQL Query Simulator', d: 'Jalankan SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE', u: 'playground.html#sql-simulator', k: 'sql query select insert update delete' },
      { t: 'Quiz', d: 'Kuis pilihan ganda 12 pertanyaan', u: 'quiz.html', k: 'kuis tes latihan soal' },
      { t: 'About', d: 'Tentang DB., misi, dan visi', u: 'about.html', k: 'tentang misi visi' }
    ];

    const dlg = document.createElement('dialog');
    dlg.className = 'search-dialog';
    dlg.setAttribute('aria-label', 'Search DB.');
    dlg.innerHTML = '<div class="search-head"><input class="input" type="search" placeholder="Cari modul, tools, atau halaman…" aria-label="Search" autocomplete="off"><button class="btn btn-outline btn-sm" type="button" data-close>Close</button></div><p class="sr-only" role="status" data-status></p><ul class="search-results"></ul>';
    document.body.appendChild(dlg);
    const input = dlg.querySelector('input');
    const list = dlg.querySelector('.search-results');
    const status = dlg.querySelector('[data-status]');

    function render(q) {
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = INDEX.filter(i => terms.every(t => `${i.t} ${i.d} ${i.k}`.toLowerCase().includes(t)));
      list.textContent = '';
      status.textContent = hits.length ? `${Math.min(hits.length, 10)} hasil ditemukan` : 'Tidak ada hasil';
      if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'search-empty';
        li.textContent = `Tidak ada hasil untuk "${q}". Coba kata kunci lain, misalnya "primary key" atau "SQL".`;
        list.appendChild(li);
        return;
      }
      hits.slice(0, 10).forEach(h => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = h.u;
        const s = document.createElement('strong'); s.textContent = h.t;
        const d = document.createElement('span'); d.textContent = h.d;
        a.append(s, d);
        li.appendChild(a);
        list.appendChild(li);
      });
    }
    input.addEventListener('input', () => render(input.value.trim()));
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = list.querySelector('a'); if (first) first.click(); }
      // In a search field Esc normally only clears the text; make it close the dialog instead
      if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    });
    list.addEventListener('click', e => { if (e.target.closest('a')) dlg.close(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
    triggers.forEach(t => t.addEventListener('click', () => { input.value = ''; render(''); dlg.showModal(); input.focus(); }));
  }

  /* ---------- Home: quiz preview ---------- */
  function initQuizPreview() {
    const root = document.querySelector('[data-quiz-preview]');
    if (!root) return;
    const buttons = root.querySelectorAll('.option');
    const fb = root.querySelector('.feedback');
    const next = root.querySelector('[data-preview-next]');
    let done = false;
    buttons.forEach(btn => btn.addEventListener('click', () => {
      if (done) return;
      done = true;
      const right = btn.hasAttribute('data-correct');
      buttons.forEach(b => {
        b.setAttribute('aria-disabled', 'true');
        const dot = b.querySelector('.dot');
        if (b.hasAttribute('data-correct')) { b.classList.add('is-correct'); dot.textContent = '✓'; }
        else if (b === btn) { b.classList.add('is-wrong'); dot.textContent = '✕'; }
      });
      fb.className = 'feedback ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right
        ? '<strong>Benar!</strong>Primary Key memberi identitas unik pada setiap record, sehingga setiap baris dapat dibedakan.'
        : '<strong>Belum tepat.</strong>Jawaban yang benar adalah “Mengidentifikasi setiap record secara unik”. Primary Key membuat setiap baris dapat dibedakan dari baris lainnya.';
      next.hidden = false;
    }));
  }

  initNav();
  initSearch();
  initQuizPreview();
  makeScrollable();
})();

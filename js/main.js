/* ==========================================================
   Lumbung — main.js
   Shared behaviour on every page: module metadata, progress store,
   mobile navigation, "continue learning" buttons, site search, and
   small helpers (icons, announcements, confirm dialog).
   Page-specific code lives in home.js, materials.js, playground.js
   and quiz.js. Everything is exposed on window.DB.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Module metadata (single source of truth for titles) ---------- */
  const MODULES = [
    { id: 1, title: 'Mengenal Database', summary: 'Apa bedanya data dan informasi, dan kenapa file Excel saja tidak cukup.', keywords: 'data informasi database pengertian manfaat excel' },
    { id: 2, title: 'DBMS: Pengelola Database', summary: 'Siapa yang sebenarnya mengurus database sehari-hari.', keywords: 'dbms mysql postgresql sqlite software pengelola' },
    { id: 3, title: 'Tabel, Record, dan Field', summary: 'Baris dan kolom: cara data disusun rapi.', keywords: 'tabel record field kolom baris tipe data' },
    { id: 4, title: 'Primary Key dan Foreign Key', summary: 'Penanda unik dan “kabel” penghubung antartabel.', keywords: 'primary key foreign key kunci unik referensi' },
    { id: 5, title: 'Relasi Antartabel', summary: 'Tiga jenis relasi dan cara menyambungkan tabel lewat Foreign Key.', keywords: 'relasi one-to-one one-to-many many-to-many junction' },
    { id: 6, title: 'Diagram ERD', summary: 'Menggambar rancangan database sebelum membuat tabel.', keywords: 'erd entitas atribut kardinalitas diagram' },
    { id: 7, title: 'Dasar-dasar SQL', summary: 'Bahasa untuk “berbicara” dengan database, mulai dari aturan sintaks dasar.', keywords: 'sql ddl dml create table sintaks' },
    { id: 8, title: 'Operasi SQL: SELECT sampai DELETE', summary: 'Menambah, membaca, mengubah, dan menghapus data, serta bahaya lupa WHERE.', keywords: 'select insert update delete where order by crud' }
  ];

  /* ---------- Small helpers ---------- */
  const pad2 = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = {
    check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>',
    cross: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    arrow: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5"/></svg>'
  };

  /* One polite live region for messages that have no visible home (e.g. "Modul 3 ditandai selesai") */
  let liveEl = null;
  function announce(text) {
    if (!liveEl) {
      liveEl = document.createElement('p');
      liveEl.className = 'sr-only';
      liveEl.setAttribute('role', 'status');
      document.body.appendChild(liveEl);
    }
    liveEl.textContent = '';
    window.setTimeout(() => { liveEl.textContent = text; }, 40);   // re-insert so repeated messages are announced again
  }

  /* ---------- Progress store (localStorage, fails safely) ---------- */
  const STORAGE_KEY = 'db.completedModules';   // unchanged: existing learners keep their progress
  let memory = [];                              // used when localStorage is blocked (private mode, strict settings)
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
      window.dispatchEvent(new CustomEvent('db:progress'));
    },
    has(id) { return this.get().includes(id); },
    toggle(id) {
      const list = this.get();
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1); else list.push(id);
      this.save(list);
      return i < 0;
    },
    reset() { this.save([]); },
    /** First module that is not finished yet, or null when all eight are done. */
    next() { const done = this.get(); const m = MODULES.find(x => !done.includes(x.id)); return m ? m.id : null; }
  };

  /* Wide tables and code blocks scroll sideways on small screens. Make them reachable by
     keyboard, but only while they really overflow (no pointless tab stops on desktop). */
  const syncScroll = el => { if (el.scrollWidth > el.clientWidth + 1) el.tabIndex = 0; else el.removeAttribute('tabindex'); };
  const scrollObserver = typeof ResizeObserver === 'undefined' ? null
    : new ResizeObserver(entries => entries.forEach(e => syncScroll(e.target.closest('.table-scroll, .code-block') || e.target)));
  function makeScrollable(scope) {
    (scope || document).querySelectorAll('.table-scroll, .code-block').forEach(el => {
      if (el.dataset.scrollWatch) return;
      el.dataset.scrollWatch = '1';
      if (!scrollObserver) { el.tabIndex = 0; return; }
      syncScroll(el);
      scrollObserver.observe(el);
      if (el.firstElementChild) scrollObserver.observe(el.firstElementChild);
    });
  }

  /* ---------- Confirm dialog (replaces window.confirm) ---------- */
  function confirmDialog({ title, message, confirmLabel, cancelLabel = 'Batal', danger = false }) {
    if (typeof HTMLDialogElement === 'undefined') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
    return new Promise(resolve => {
      const dlg = document.createElement('dialog');
      dlg.className = 'dialog confirm-dialog';
      dlg.setAttribute('aria-labelledby', 'confirm-title');
      dlg.setAttribute('aria-describedby', 'confirm-msg');
      dlg.innerHTML = '<div class="confirm-body"><h2 id="confirm-title"></h2><p id="confirm-msg"></p>' +
        '<div class="confirm-actions"><button class="btn btn-outline" type="button" data-cancel autofocus></button>' +
        `<button class="btn${danger ? ' btn-danger' : ''}" type="button" data-ok></button></div></div>`;
      dlg.querySelector('#confirm-title').textContent = title;
      dlg.querySelector('#confirm-msg').textContent = message;
      dlg.querySelector('[data-cancel]').textContent = cancelLabel;
      dlg.querySelector('[data-ok]').textContent = confirmLabel;
      let result = false;
      dlg.querySelector('[data-ok]').addEventListener('click', () => { result = true; dlg.close(); });
      dlg.querySelector('[data-cancel]').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
      document.body.appendChild(dlg);
      dlg.showModal();
    });
  }

  /* ---------- Table and message helpers shared by the home page and the playground ---------- */
  /** Draws columns + rows into a <table>. opts.rowClass(row) may return a class for a row (e.g. 'is-new'). */
  function renderTable(table, columns, rows, opts) {
    const rowClass = opts && opts.rowClass;
    table.textContent = '';
    const hr = table.createTHead().insertRow();
    columns.forEach(c => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; hr.appendChild(th); });
    const tb = table.createTBody();
    rows.forEach(r => {
      const tr = tb.insertRow();
      const cls = rowClass && rowClass(r);
      if (cls) tr.className = cls;
      columns.forEach(c => { const td = tr.insertCell(); td.textContent = r[c] == null ? 'NULL' : r[c]; if (r[c] == null) td.className = 'is-null'; });
    });
    if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = columns.length || 1; td.className = 'is-empty'; td.textContent = '(0 record)'; }
  }
  function setMsg(el, ok, text) {
    el.className = 'msg ' + (ok ? 'msg-ok' : 'msg-error');
    el.textContent = (ok ? 'Berhasil: ' : 'Error: ') + text;
  }
  function setResultVisible(tableEl, visible) {
    const wrap = tableEl.closest('[data-result-wrap]') || tableEl.parentElement;
    wrap.hidden = !visible;
  }
  /** Shows the message, and the result table only for SELECT (other commands change the data instead). */
  function showSqlResult(res, msgEl, tableEl) {
    setMsg(msgEl, res.ok, res.message);
    const hasRows = res.ok && res.type === 'select';
    if (hasRows) renderTable(tableEl, res.columns, res.rows); else tableEl.textContent = '';
    setResultVisible(tableEl, hasRows);
  }

  window.DB = Object.assign(window.DB || {}, { MODULES, Progress, ICONS, pad2, esc, reducedMotion, announce, makeScrollable, confirmDialog, renderTable, setMsg, setResultVisible, showSqlResult });

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('primary-nav');
    if (!toggle || !menu) return;
    const setOpen = (open, returnFocus) => {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      if (!open && returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', e => {
      if (menu.classList.contains('is-open') && !e.target.closest('.nav')) setOpen(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false, menu.contains(document.activeElement) || document.activeElement === toggle);
    });
    const desktop = window.matchMedia('(min-width: 960px)');   // keep in sync with responsive.css
    const closeOnDesktop = () => setOpen(false);
    if (desktop.addEventListener) desktop.addEventListener('change', closeOnDesktop);
    else if (desktop.addListener) desktop.addListener(closeOnDesktop); // older Safari
  }

  /* ---------- "Continue learning" buttons: [data-continue="Lanjut modul {n}"] ---------- */
  function initContinue() {
    const els = document.querySelectorAll('[data-continue]');
    if (!els.length) return;
    els.forEach(el => { el.dataset.baseLabel = el.textContent; el.dataset.baseHref = el.getAttribute('href'); });
    const apply = () => {
      const done = Progress.get(), next = Progress.next();
      els.forEach(el => {
        if (!done.length) { el.textContent = el.dataset.baseLabel; el.setAttribute('href', el.dataset.baseHref); }
        else if (next === null) { el.textContent = 'Kerjakan kuis'; el.setAttribute('href', 'quiz.html'); }
        else { el.textContent = el.dataset.continue.replace('{n}', next); el.setAttribute('href', `materials.html#module-${next}`); }
      });
    };
    apply();
    window.addEventListener('db:progress', apply);
    window.addEventListener('storage', e => { if (e.key === STORAGE_KEY) apply(); });
  }

  /* ---------- Links that name their module: [data-module-link] ---------- */
  function initModuleLinks() {
    document.querySelectorAll('[data-module-link]').forEach(a => {
      const m = MODULES.find(x => '#module-' + x.id === new URL(a.href, location.href).hash);
      if (m) a.textContent = `Baca Modul ${pad2(m.id)}: ${m.title}`;
    });
  }

  /* ---------- Site search ---------- */
  function initSearch() {
    const triggers = document.querySelectorAll('[data-search-open]');
    if (!triggers.length) return;
    if (typeof HTMLDialogElement === 'undefined') { triggers.forEach(t => { t.hidden = true; }); return; }

    const PAGE = 'Halaman', TOOL = 'Alat';
    const INDEX = [
      { t: 'Beranda', d: 'Halaman utama Lumbung', u: 'index.html', k: 'beranda utama', kind: PAGE },
      { t: 'Materi — semua modul', d: 'Daftar delapan modul pembelajaran', u: 'materials.html', k: 'materi belajar modul', kind: PAGE },
      ...MODULES.map(m => ({ t: `${pad2(m.id)} ${m.title}`, d: m.summary, u: `materials.html#module-${m.id}`, k: m.keywords, kind: 'Modul', id: m.id })),
      { t: 'Coba Langsung', d: 'Empat simulasi interaktif', u: 'playground.html', k: 'simulasi latihan tools', kind: PAGE },
      { t: 'Table Viewer', d: 'Lihat field dan record, tambah atau hapus data contoh', u: 'playground.html#table-viewer', k: 'tabel field record students', kind: TOOL },
      { t: 'Key Explorer', d: 'Primary Key dan Foreign Key pada dua tabel', u: 'playground.html#key-explorer', k: 'primary key foreign key kunci', kind: TOOL },
      { t: 'Relationship Visualizer', d: 'Diagram one-to-one, one-to-many, many-to-many', u: 'playground.html#relationship-visualizer', k: 'relasi diagram hubungan', kind: TOOL },
      { t: 'SQL Query Simulator', d: 'Jalankan SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE', u: 'playground.html#sql-simulator', k: 'sql query select insert update delete', kind: TOOL },
      { t: 'Kuis', d: 'Kuis pilihan ganda 12 pertanyaan', u: 'quiz.html', k: 'kuis quiz tes latihan soal', kind: PAGE },
      { t: 'Tentang', d: 'Untuk siapa dan batasan simulasi', u: 'about.html', k: 'tentang about batasan', kind: PAGE }
    ];

    const dlg = document.createElement('dialog');
    dlg.className = 'dialog search-dialog';
    dlg.setAttribute('aria-label', 'Cari di Lumbung');
    dlg.innerHTML = '<div class="search-head"><input class="input" type="search" placeholder="Cari modul, alat, atau halaman…" aria-label="Cari" autocomplete="off" enterkeyhint="search">' +
      '<button class="btn btn-outline btn-sm" type="button" data-close>Tutup</button></div>' +
      '<p class="sr-only" role="status" data-status></p><ul class="search-results" aria-label="Hasil pencarian"></ul>';
    document.body.appendChild(dlg);
    const input = dlg.querySelector('input');
    const list = dlg.querySelector('.search-results');
    const status = dlg.querySelector('[data-status]');

    /* Lesson text is searchable too. It is only fetched the first time search opens. */
    let lessonText = null;
    const stripTags = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    function buildLessonText() {
      const C = window.DB.CONTENT;
      if (!C) return;
      lessonText = {};
      Object.keys(C).forEach(id => { const c = C[id]; lessonText[id] = stripTags([c.lead, c.objectives.join('. '), c.body, c.example, c.visual.caption].join(' ')); });
      render(input.value.trim());
    }
    function loadLessons() {
      if (lessonText) return;
      if (window.DB.CONTENT) { buildLessonText(); return; }
      if (document.querySelector('script[data-lessons]')) return;
      const s = document.createElement('script');
      s.src = 'js/module-content.js'; s.async = true; s.dataset.lessons = '1';
      s.onload = buildLessonText;
      document.head.appendChild(s);
    }
    const snippet = (text, term) => {
      const i = text.toLowerCase().indexOf(term);
      if (i < 0) return '';
      const from = Math.max(0, i - 38), to = Math.min(text.length, i + term.length + 72);
      return (from > 0 ? '…' : '') + text.slice(from, to).trim() + (to < text.length ? '…' : '');
    };

    function search(q) {
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.length) return INDEX.slice(0, 8).map(item => ({ item, desc: item.d }));
      const out = [];
      INDEX.forEach(item => {
        const title = item.t.toLowerCase(), keys = item.k.toLowerCase(), desc = item.d.toLowerCase();
        const all = `${title} ${desc} ${keys}`;
        if (terms.every(t => all.includes(t))) {
          out.push({ item, desc: item.d, score: terms.reduce((s, t) => s + (title.includes(t) ? 3 : 0) + (keys.includes(t) ? 2 : 0) + (desc.includes(t) ? 1 : 0), 0) });
        } else if (item.id && lessonText && lessonText[item.id]) {
          const body = lessonText[item.id].toLowerCase();
          if (terms.every(t => body.includes(t))) out.push({ item, desc: snippet(lessonText[item.id], terms[0]), score: 0.5, body: true });
        }
      });
      return out.sort((a, b) => b.score - a.score);
    }

    function render(q) {
      const hits = search(q).slice(0, 8);
      list.textContent = '';
      status.textContent = hits.length ? `${hits.length} hasil ditemukan` : 'Tidak ada hasil';
      if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'search-empty';
        li.textContent = `Tidak ada hasil untuk “${q}”. Coba kata kunci lain, misalnya “primary key” atau “SQL”.`;
        list.appendChild(li);
        return;
      }
      hits.forEach(h => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = h.item.u;
        const top = document.createElement('span'); top.className = 'search-hit-top';
        const s = document.createElement('strong'); s.textContent = h.item.t;
        const kind = document.createElement('span'); kind.className = 'search-kind'; kind.textContent = h.body ? 'Isi modul' : h.item.kind;
        top.append(s, kind);
        const d = document.createElement('span'); d.className = 'search-desc'; d.textContent = h.desc;
        a.append(top, d);
        li.appendChild(a);
        list.appendChild(li);
      });
    }

    input.addEventListener('input', () => render(input.value.trim()));
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = list.querySelector('a'); if (first) first.click(); }
      if (e.key === 'ArrowDown') { const first = list.querySelector('a'); if (first) { e.preventDefault(); first.focus(); } }
      // In a search field Esc normally only clears the text; make it close the dialog instead
      if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    });
    list.addEventListener('keydown', e => {
      const links = [...list.querySelectorAll('a')], i = links.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[i]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); if (i === 0) input.focus(); else links[i - 1].focus(); }
    });
    list.addEventListener('click', e => { if (e.target.closest('a')) dlg.close(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
    triggers.forEach(t => t.addEventListener('click', () => {
      input.value = '';
      render('');
      dlg.showModal();
      input.focus();
      loadLessons();
    }));
  }

  initNav();
  initContinue();
  initModuleLinks();
  initSearch();
  makeScrollable();
})();

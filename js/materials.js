/* ==========================================================
   Lumbung — materials.js
   materials.html: the module list (grouped in three parts), the
   progress card, and the reader for a single module. Routing uses
   the URL hash (#module-1 … #module-8), as before.
   Needs main.js (window.DB) and module-content.js (DB.CONTENT).
   ========================================================== */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const listView = $('list-view');
  if (!listView) return;
  const { MODULES, Progress, ICONS, pad2, esc, makeScrollable, confirmDialog, announce, reducedMotion } = window.DB;
  const CONTENT = window.DB.CONTENT;
  const grid = $('module-grid'), moduleView = $('module-view'), article = $('module-article'), steps = $('module-steps');
  const baseTitle = document.title;
  const flip = ICONS.arrow.replace('<svg ', '<svg class="flip" ');

  /* The eight modules read as three parts */
  const PARTS = [
    { title: 'Fondasi data', range: [1, 4], blurb: 'Apa itu database, siapa yang mengelolanya, dan bagaimana tabel dikenali.' },
    { title: 'Menghubungkan tabel', range: [5, 6], blurb: 'Relasi antartabel dan cara menggambar rancangannya dengan ERD.' },
    { title: 'Berbicara dengan database', range: [7, 8], blurb: 'Dasar SQL, lalu operasi yang paling sering dipakai.' }
  ];

  /* ---------- SQL highlighting for <pre data-sql> blocks (regex hoisted: built once) ---------- */
  const SQL_KEYWORDS = /\b(SELECT|FROM|WHERE|ORDER BY|ASC|DESC|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|CREATE TABLE|PRIMARY KEY|NOT NULL|AND|OR|LIKE|INT|VARCHAR|NULL)\b/g;
  function highlightSql(el) {
    el.innerHTML = el.textContent.split('\n').map(line => {
      const i = line.indexOf('--');
      const code = i < 0 ? line : line.slice(0, i);
      const cm = i < 0 ? '' : line.slice(i);
      return esc(code).replace(SQL_KEYWORDS, '<span class="kw">$1</span>') + (cm ? `<span class="cm">${esc(cm)}</span>` : '');
    }).join('\n');
  }

  /* ---------- Module list + progress card ---------- */
  function renderGrid() {
    const done = Progress.get(), next = Progress.next();
    grid.textContent = '';
    PARTS.forEach((p, idx) => {
      const [from, to] = p.range;
      const sec = document.createElement('section');
      sec.className = 'part';
      sec.setAttribute('aria-labelledby', `part-${idx + 1}`);
      sec.innerHTML = `<div class="part-head"><h3 id="part-${idx + 1}">${esc(p.title)}</h3><p class="part-range">Modul ${pad2(from)}–${pad2(to)}</p><p>${esc(p.blurb)}</p></div><div class="part-list"></div>`;
      const list = sec.querySelector('.part-list');
      MODULES.filter(m => m.id >= from && m.id <= to).forEach(m => {
        const isDone = done.includes(m.id), isNext = m.id === next;
        const a = document.createElement('a');
        a.className = 'module-card' + (isDone ? ' is-done' : '') + (isNext ? ' is-next' : '');
        a.href = `#module-${m.id}`;
        const status = isDone ? `<span class="status status-done">${ICONS.check}Selesai</span>`
          : isNext ? `<span class="status status-next">${done.length ? 'Berikutnya' : 'Mulai di sini'}</span>` : '';
        a.innerHTML = `<span class="num">${pad2(m.id)}</span><div><h4>${esc(m.title)}</h4><p>${esc(m.summary)}</p></div>${status}`;
        list.appendChild(a);
      });
      grid.appendChild(sec);
    });
  }

  function renderJourney() {
    const done = Progress.get(), next = Progress.next();
    const text = `${done.length} dari ${MODULES.length} modul selesai`;
    $('journey-count').textContent = text;
    const bar = $('journey-bar');
    bar.setAttribute('aria-valuenow', String(done.length));
    bar.setAttribute('aria-valuetext', text);
    [...bar.children].forEach((seg, i) => { seg.className = done.includes(i + 1) ? 'is-done' : ''; });
    const btn = $('journey-continue');
    if (next) { btn.href = `#module-${next}`; btn.textContent = done.length ? `Lanjut: Modul ${pad2(next)}` : 'Mulai dari modul 1'; }
    else { btn.href = 'quiz.html'; btn.textContent = 'Semua modul selesai. Kerjakan kuis'; }
    $('journey-reset').hidden = !done.length;          // nothing to reset yet
  }

  $('journey-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Hapus progres belajar?',
      message: 'Semua modul yang sudah kamu tandai selesai di browser ini akan kembali ke belum selesai. Skor kuis terbaikmu tidak ikut terhapus.',
      confirmLabel: 'Hapus progres', danger: true
    });
    if (!ok) return;
    Progress.reset();
    renderGrid();
    renderJourney();
    announce('Progres belajar dihapus.');
    $('journey-continue').focus();
  });

  /* ---------- Reader: sidebar steps, with the sections of the open module ---------- */
  let currentId = 0, currentToc = null, stopTracking = () => {};

  function renderSteps(current, toc) {
    steps.textContent = '';
    MODULES.forEach(m => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#module-${m.id}`;
      if (m.id === current) a.setAttribute('aria-current', 'true');
      a.innerHTML = `<span class="n">${pad2(m.id)}</span><span>${esc(m.title)}</span>${Progress.has(m.id) ? `<span class="tick" role="img" aria-label="selesai">${ICONS.check}</span>` : ''}`;
      li.appendChild(a);
      if (m.id === current && toc) li.appendChild(toc);
      steps.appendChild(li);
    });
    const here = steps.querySelector('[aria-current]');
    if (here && steps.scrollWidth > steps.clientWidth) here.scrollIntoView({ inline: 'center', block: 'nearest' });  // phone: keep the current chip visible
  }

  /* "On this module" list: every h2 of the article becomes a button that scrolls to it */
  function buildToc() {
    const heads = [...article.querySelectorAll('.prose h2, .example h2, .practice h2')];
    heads.forEach((h, i) => { h.id = h.id || `sec-${i + 1}`; });
    const ul = document.createElement('ul');
    ul.className = 'module-toc';
    ul.setAttribute('aria-label', 'Bagian dalam modul ini');
    heads.forEach(h => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.target = h.id;
      b.textContent = h.textContent;
      b.addEventListener('click', () => {
        h.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      });
      li.appendChild(b);
      ul.appendChild(li);
    });
    // highlight the section being read (passive scroll listener, one frame at a time)
    let ticking = false;
    const update = () => {
      ticking = false;
      if (!ul.offsetParent) return;                    // hidden on small screens
      const line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64) + 140;
      let active = heads[0];
      heads.forEach(h => { if (h.getBoundingClientRect().top <= line) active = h; });
      ul.querySelectorAll('button').forEach(b => { if (b.dataset.target === (active && active.id)) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    stopTracking = () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    update();
    return ul;
  }

  const doneLabel = done => (done ? `${ICONS.check}Selesai` : 'Tandai selesai');
  function jumpToTop() {
    const root = document.documentElement;
    root.style.scrollBehavior = 'auto';                // a new module should open at the top at once, not scroll there
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { root.style.scrollBehavior = ''; });
  }

  function showModule(id) {
    stopTracking();
    const meta = MODULES[id - 1], c = CONTENT[id];
    const prev = MODULES[id - 2], next = MODULES[id];
    const done = Progress.has(id);
    currentId = id;
    listView.hidden = true;
    moduleView.hidden = false;
    article.innerHTML = `
      <header class="module-head">
        <p class="module-kicker">Modul ${pad2(id)} dari ${MODULES.length}</p>
        <h1 class="module-title">${esc(meta.title)}</h1>
        <p class="lead">${c.lead}</p>
      </header>
      <section class="objectives" aria-labelledby="obj-title"><h2 id="obj-title">Tujuan belajar</h2><ul>${c.objectives.map(o => `<li>${o}</li>`).join('')}</ul></section>
      <div class="prose">${c.body}</div>
      <section class="example" aria-labelledby="ex-title"><h2 id="ex-title">Contoh penerapan</h2>${c.example}</section>
      <figure class="figure">${c.visual.html}<figcaption>${c.visual.caption}</figcaption></figure>
      <section class="practice panel" aria-labelledby="mq-title" data-mini-quiz>
        <h2 id="mq-title">Soal latihan</h2>
        <p class="q-title">${esc(c.quiz.q)}</p>
        <div class="options" role="group" aria-labelledby="mq-title">${c.quiz.options.map((o, i) => `<button class="option" type="button" data-i="${i}"><span class="option-key" aria-hidden="true">${'ABCDE'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div class="feedback" role="status"></div>
      </section>
      <nav class="module-nav" aria-label="Pindah modul">
        ${prev ? `<a class="btn btn-outline" href="#module-${prev.id}">${flip}${pad2(prev.id)} ${esc(prev.title)}</a>` : '<span></span>'}
        <button class="btn btn-done${done ? ' btn-outline' : ''}" type="button" id="mark-done" aria-pressed="${done}">${doneLabel(done)}</button>
        ${next ? `<a class="btn" href="#module-${next.id}">${pad2(next.id)} ${esc(next.title)}${ICONS.arrow}</a>` : `<a class="btn" href="quiz.html">Kerjakan kuis${ICONS.arrow}</a>`}
      </nav>`;
    article.querySelectorAll('pre[data-sql]').forEach(highlightSql);
    makeScrollable(article);
    bindPractice(c.quiz);
    currentToc = buildToc();
    renderSteps(id, currentToc);
    $('mark-done').addEventListener('click', e => {
      const now = Progress.toggle(id);
      setDoneButton(now);
      renderSteps(id, currentToc);
      announce(now ? `Modul ${id} ditandai selesai.` : `Tanda selesai Modul ${id} dibatalkan.`);
    });
    document.title = `${pad2(id)} ${meta.title} — Lumbung`;
    jumpToTop();
    article.focus({ preventScroll: true });
  }

  function setDoneButton(now) {
    const b = $('mark-done');
    if (!b) return;
    b.innerHTML = doneLabel(now);
    b.classList.toggle('btn-outline', now);
    b.setAttribute('aria-pressed', String(now));
  }

  /* One practice question per module. A wrong pick only disables that option; the right pick locks the question. */
  function bindPractice(quiz) {
    const root = article.querySelector('[data-mini-quiz]');
    const fb = root.querySelector('.feedback');
    const mark = (btn, svg, text) => {
      btn.querySelector('.option-key').innerHTML = svg;
      const s = document.createElement('span'); s.className = 'sr-only'; s.textContent = text; btn.appendChild(s);
    };
    let solved = false;
    root.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => {
      if (solved || btn.getAttribute('aria-disabled') === 'true') return;
      if (Number(btn.dataset.i) === quiz.answer) {
        solved = true;
        btn.classList.add('is-correct');
        mark(btn, ICONS.check, ' (jawaban benar)');
        root.querySelectorAll('.option').forEach(b => b.setAttribute('aria-disabled', 'true'));
        fb.className = 'feedback ok';
        fb.innerHTML = `<strong>Benar!</strong><p>${esc(quiz.explain)}</p>`;
      } else {
        btn.classList.add('is-wrong');
        mark(btn, ICONS.cross, ' (kurang tepat)');
        btn.setAttribute('aria-disabled', 'true');
        fb.className = 'feedback bad';
        fb.innerHTML = '<strong>Belum tepat.</strong><p>Baca kembali penjelasan di atas, lalu coba pilihan lain.</p>';
      }
    }));
  }

  function showList() {
    stopTracking();
    currentId = 0;
    moduleView.hidden = true;
    listView.hidden = false;
    document.title = baseTitle;
    renderGrid();
    renderJourney();
    if (location.hash === '#journey') requestAnimationFrame(() => $('journey').scrollIntoView());
  }

  function route() {
    const hash = location.hash;
    const m = /^#module-(\d+)$/.exec(hash);
    const id = m ? Number(m[1]) : 0;
    if (id >= 1 && id <= MODULES.length) showModule(id);
    else if (hash === '' || hash === '#journey' || hash.startsWith('#module-')) showList();
    else if (moduleView.hidden) showList();
    // any other anchor (such as the "Skip to content" link) keeps the current view
  }

  /* Progress changed in another tab: refresh what is on screen without resetting the reader */
  window.addEventListener('storage', e => {
    if (e.key !== 'db.completedModules') return;
    if (currentId) { renderSteps(currentId, currentToc); setDoneButton(Progress.has(currentId)); }
    else { renderGrid(); renderJourney(); }
  });
  window.addEventListener('hashchange', route);
  route();
})();

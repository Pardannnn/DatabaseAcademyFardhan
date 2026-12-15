/* ==========================================================
   Lumbung — playground.js
   The four interactive tools on playground.html:
   Table Viewer, Key Explorer, Relationship Visualizer and the
   SQL Query Simulator, plus the tab switcher that hosts them.
   Needs main.js (window.DB) and sql-engine.js (window.DBSql).
   Each tool owns its own state and exposes nothing globally.
   ========================================================== */
(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const { renderTable, setMsg, showSqlResult, setResultVisible, esc, reducedMotion } = window.DB;
  const DBSql = window.DBSql;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* =========================================================
     1. TABLE VIEWER
     ========================================================= */
  function initTableViewer() {
    const table = $('#tv-table');
    if (!table) return;
    const FIELDS = ['id', 'name', 'class', 'age'];
    const TYPE = { id: 'angka', name: 'teks', class: 'teks', age: 'angka' };
    const note = $('#tv-note'), msg = $('#tv-msg'), count = $('#tv-count'), form = $('#tv-form'), visual = $('#tv-visual');
    let rows = DBSql.seed();
    let sel = null;                       // { type: 'field' | 'record', key }

    function explain() {
      if (!sel) {
        note.textContent = 'Klik nama kolom (field) atau salah satu baris (record) untuk melihat penjelasannya.';
        visual.textContent = '';
        return;
      }
      if (sel.type === 'field') {
        note.textContent = `Field "${sel.key}" adalah satu kolom. Ia menyimpan satu jenis data (${TYPE[sel.key]}) untuk semua record. Pada tabel ini ada ${rows.length} nilai di field ini.`;
        visual.innerHTML = `<dl class="kv"><dt>field</dt><dd>${esc(sel.key)}</dd><dt>tipe data</dt><dd>${TYPE[sel.key]}</dd><dt>jumlah nilai</dt><dd>${rows.length}</dd></dl>` +
          `<p class="table-caption mt-md">Semua nilai di kolom ini</p><ul class="value-list">${rows.map(r => `<li>${esc(r[sel.key])}</li>`).join('')}</ul>`;
      } else {
        const r = rows.find(x => x.id === sel.key);
        note.textContent = `Record dengan id ${r.id} adalah satu baris: kumpulan nilai lengkap tentang satu siswa (${FIELDS.map(f => `${f} = ${r[f]}`).join(', ')}).`;
        visual.innerHTML = `<dl class="kv">${FIELDS.map(f => `<dt>${f}</dt><dd>${esc(r[f])}</dd>`).join('')}</dl>`;
      }
    }

    function draw(refocus) {
      table.textContent = '';
      const head = table.createTHead().insertRow();
      FIELDS.forEach(f => {
        const th = document.createElement('th');
        th.scope = 'col';
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'th-btn'; b.textContent = f; b.dataset.field = f;
        const on = sel && sel.type === 'field' && sel.key === f;
        b.setAttribute('aria-pressed', String(!!on));
        b.addEventListener('click', () => { sel = { type: 'field', key: f }; draw(`.th-btn[data-field="${f}"]`); });
        th.appendChild(b);
        if (on) th.classList.add('is-hl');
        head.appendChild(th);
      });
      const act = document.createElement('th'); act.scope = 'col'; act.textContent = 'aksi'; head.appendChild(act);

      const tb = table.createTBody();
      rows.forEach(r => {
        const tr = tb.insertRow();
        tr.className = 'is-pickable';
        FIELDS.forEach((f, i) => {
          const td = tr.insertCell();
          if (i === 0) {                                   // the id cell is the keyboard handle for selecting a record
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'cell-btn'; b.textContent = r.id; b.dataset.id = r.id;
            b.setAttribute('aria-label', `Pilih record id ${r.id}`);
            td.appendChild(b);
          } else td.textContent = r[f];
          if (sel && sel.type === 'field' && sel.key === f) td.classList.add('is-hl');
        });
        if (sel && sel.type === 'record' && sel.key === r.id) { tr.classList.add('is-hl'); tr.setAttribute('aria-current', 'true'); }
        tr.addEventListener('click', e => {
          if (e.target.closest('.btn-del')) return;
          sel = { type: 'record', key: r.id };
          draw(`.cell-btn[data-id="${r.id}"]`);
        });
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'btn-del'; del.textContent = 'Hapus';
        del.setAttribute('aria-label', `Hapus record id ${r.id} (${r.name})`);
        del.addEventListener('click', e => {
          e.stopPropagation();
          const position = rows.findIndex(x => x.id === r.id);
          rows = rows.filter(x => x.id !== r.id);
          if (sel && sel.type === 'record' && sel.key === r.id) sel = null;
          setMsg(msg, true, `Record id ${r.id} (${r.name}) dihapus dari tabel contoh.`);
          draw();
          // keep keyboard focus inside the tool after the clicked button disappears
          const buttons = table.querySelectorAll('.btn-del');
          (buttons[Math.min(position, buttons.length - 1)] || $('#tv-name')).focus();
        });
        tr.insertCell().appendChild(del);
      });
      if (!rows.length) {
        const td = tb.insertRow().insertCell();
        td.colSpan = FIELDS.length + 1; td.className = 'is-empty';
        td.textContent = 'Tabel kosong. Tambahkan record baru atau tekan Kembalikan tabel.';
      }
      count.textContent = `students: ${FIELDS.length} field, ${rows.length} record`;
      explain();
      if (refocus) { const el = $(refocus, table); if (el) el.focus(); }
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#tv-name').value.trim();
      const age = Number($('#tv-age').value);
      if (!name) { setMsg(msg, false, 'Kolom name wajib diisi. Ketik nama siswa terlebih dahulu.'); $('#tv-name').focus(); return; }
      if (!Number.isInteger(age) || age < 10 || age > 25) { setMsg(msg, false, 'Kolom age harus berupa bilangan bulat antara 10 dan 25.'); $('#tv-age').focus(); return; }
      const id = Math.max(0, ...rows.map(r => r.id)) + 1;
      rows.push({ id, name, class: $('#tv-class').value, age });
      sel = { type: 'record', key: id };
      setMsg(msg, true, `Record baru ditambahkan dengan id ${id}. Data ini hanya simulasi dan akan hilang saat halaman dimuat ulang.`);
      form.reset();
      $('#tv-age').value = 16;
      draw();
    });
    $('#tv-reset').addEventListener('click', () => { rows = DBSql.seed(); sel = null; setMsg(msg, true, 'Tabel dikembalikan ke data awal.'); draw(); });
    draw();
  }

  /* =========================================================
     2. KEY EXPLORER
     ========================================================= */
  function initKeyExplorer() {
    const tc = $('#ke-classes'), ts = $('#ke-students');
    if (!tc) return;
    const CLASSES = [
      { class_id: 1, class_name: 'X RPL', homeroom: 'Bu Sari' },
      { class_id: 2, class_name: 'X TKJ', homeroom: 'Pak Dani' },
      { class_id: 3, class_name: 'X MM', homeroom: 'Bu Lina' }
    ];
    const SEED_S = [
      { student_id: 101, name: 'Andi', class_id: 1 },
      { student_id: 102, name: 'Budi', class_id: 2 },
      { student_id: 103, name: 'Citra', class_id: 1 },
      { student_id: 104, name: 'Dewi', class_id: 3 }
    ];
    let students = SEED_S.map(r => ({ ...r }));
    let mode = 'none', picked = null;
    const note = $('#ke-note'), msg = $('#ke-msg');
    const chips = document.querySelectorAll('[data-ke-mode]');

    function head(tr, cols, pk, fk) {
      cols.forEach(c => {
        const th = document.createElement('th'); th.scope = 'col'; th.textContent = c;
        if (c === pk) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = 'PK'; th.appendChild(b); }
        if (c === fk) { const b = document.createElement('span'); b.className = 'badge badge-fk'; b.textContent = 'FK'; th.appendChild(b); }
        tr.appendChild(th);
      });
    }
    function draw(refocus) {
      const cCols = ['class_id', 'class_name', 'homeroom'], sCols = ['student_id', 'name', 'class_id'];
      tc.textContent = ''; ts.textContent = '';
      head(tc.createTHead().insertRow(), cCols, 'class_id', null);
      head(ts.createTHead().insertRow(), sCols, 'student_id', 'class_id');
      const linkedClass = picked ? (students.find(s => s.student_id === picked) || {}).class_id : null;
      const tbc = tc.createTBody();
      CLASSES.forEach(c => {
        const tr = tbc.insertRow();
        cCols.forEach(k => {
          const td = tr.insertCell(); td.textContent = c[k];
          if (mode === 'pk' && k === 'class_id') td.classList.add('is-hl');
        });
        if (mode === 'link' && c.class_id === linkedClass) tr.classList.add('is-hl');
      });
      const tbs = ts.createTBody();
      students.forEach(s => {
        const tr = tbs.insertRow();
        tr.className = 'is-pickable';
        sCols.forEach((k, i) => {
          const td = tr.insertCell();
          if (i === 0) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'cell-btn'; b.textContent = s.student_id; b.dataset.sid = s.student_id;
            b.setAttribute('aria-label', `Pilih siswa dengan student_id ${s.student_id}`);
            td.appendChild(b);
          } else td.textContent = s[k];
          // in "relasinya" mode the picked student's FK value is spelled out next to the class it points to
          if (mode === 'link' && s.student_id === picked && k === 'class_id') {
            const c = CLASSES.find(x => x.class_id === s.class_id);
            if (c) td.textContent = `${s.class_id} → ${c.class_name}`;
          }
          if (mode === 'pk' && k === 'student_id') td.classList.add('is-hl');
          if (mode === 'fk' && k === 'class_id') td.classList.add('is-hl-rose');
        });
        if (mode === 'link' && s.student_id === picked) tr.classList.add('is-hl-rose');
        tr.addEventListener('click', () => { picked = s.student_id; mode = 'link'; draw(`.cell-btn[data-sid="${s.student_id}"]`); });
      });
      chips.forEach(ch => ch.setAttribute('aria-pressed', String(ch.dataset.keMode === mode)));
      note.textContent = explain();
      if (refocus) { const el = $(refocus, ts); if (el) el.focus(); }
    }
    function explain() {
      if (mode === 'pk') return 'Primary Key (classes.class_id dan students.student_id): nilainya unik dan tidak boleh kosong. Karena unik, kita bisa menunjuk tepat satu record. Misalnya class_id = 2 pasti X TKJ.';
      if (mode === 'fk') return 'Foreign Key (students.class_id): kolom yang menyimpan nilai Primary Key dari tabel classes. Nilainya boleh berulang, karena beberapa siswa bisa berada di kelas yang sama.';
      if (mode === 'link') {
        const s = students.find(x => x.student_id === picked);
        const c = s && CLASSES.find(x => x.class_id === s.class_id);
        return s && c ? `${s.name} (student_id ${s.student_id}) menyimpan class_id = ${s.class_id}. Nilai itu menunjuk record kelas ${c.class_name}, wali kelas ${c.homeroom}. Dua tabel terhubung tanpa menyalin data kelas ke setiap siswa.` : '';
      }
      return 'Pilih salah satu mode di atas, atau klik sebuah baris pada tabel students untuk melihat hubungannya dengan tabel classes.';
    }
    chips.forEach(ch => ch.addEventListener('click', () => {
      mode = ch.dataset.keMode;
      if (mode === 'link' && picked === null) picked = students[0] ? students[0].student_id : null;
      draw();
    }));
    $('#ke-form').addEventListener('submit', e => {
      e.preventDefault();
      const sid = Number($('#ke-sid').value), cid = Number($('#ke-cid').value), name = $('#ke-name').value.trim();
      if (!Number.isInteger(sid) || !Number.isInteger(cid) || sid < 1 || cid < 1 || $('#ke-sid').value === '' || $('#ke-cid').value === '') { setMsg(msg, false, 'student_id dan class_id harus berupa bilangan bulat positif (1, 2, 3, ...).'); return; }
      if (!name) { setMsg(msg, false, 'Kolom name wajib diisi.'); $('#ke-name').focus(); return; }
      if (students.some(s => s.student_id === sid)) { setMsg(msg, false, `Ditolak: Primary Key ${sid} sudah ada di tabel students. Primary Key harus unik.`); return; }
      if (!CLASSES.some(c => c.class_id === cid)) { setMsg(msg, false, `Ditolak: class_id ${cid} tidak ada di tabel classes. Foreign Key harus merujuk ke Primary Key yang ada (referential integrity). Pilih 1, 2, atau 3.`); return; }
      students.push({ student_id: sid, name, class_id: cid });
      picked = sid; mode = 'link';
      setMsg(msg, true, `Diterima: ${name} ditambahkan dengan student_id ${sid} dan class_id ${cid}. Primary Key unik dan Foreign Key valid. Ubah student_id sebelum mencoba lagi.`);
      $('#ke-sid').value = sid + 1;
      draw();
    });
    $('#ke-reset').addEventListener('click', () => {
      students = SEED_S.map(r => ({ ...r })); mode = 'none'; picked = null;
      $('#ke-sid').value = 105; $('#ke-cid').value = 2;
      setMsg(msg, true, 'Tabel dikembalikan ke data awal.');
      draw();
    });
    draw();
  }

  /* =========================================================
     3. RELATIONSHIP VISUALIZER
     ========================================================= */
  const RELS = {
    'one-to-one': {
      label: 'One-to-One', notation: '1 : 1',
      left: { title: 'students', items: ['Andi', 'Budi', 'Citra'] },
      right: { title: 'student_cards', items: ['CARD-001', 'CARD-002', 'CARD-003'] },
      links: [[0, 0], [1, 1], [2, 2]],
      text: 'Satu record di tabel A hanya berpasangan dengan paling banyak satu record di tabel B, dan sebaliknya.',
      example: 'Satu siswa memiliki satu kartu pelajar, dan satu kartu pelajar hanya dimiliki satu siswa.',
      impl: 'Letakkan Foreign Key di salah satu tabel (misalnya student_cards.student_id) dan beri aturan UNIQUE agar tidak ada nilai kembar.'
    },
    'one-to-many': {
      label: 'One-to-Many', notation: '1 : N',
      left: { title: 'classes', items: ['X RPL', 'X TKJ', 'X MM'] },
      right: { title: 'students', items: ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko'] },
      links: [[0, 0], [1, 1], [0, 2], [2, 3], [1, 4]],
      text: 'Satu record di tabel A bisa berhubungan dengan banyak record di tabel B, tetapi setiap record B hanya punya satu induk di tabel A.',
      example: 'Satu kelas memiliki banyak siswa, tetapi setiap siswa hanya berada di satu kelas.',
      impl: 'Letakkan Foreign Key di sisi “many”: students.class_id merujuk ke classes.class_id.'
    },
    'many-to-many': {
      label: 'Many-to-Many', notation: 'M : N',
      left: { title: 'students', items: ['Andi', 'Budi', 'Citra'] },
      right: { title: 'courses', items: ['Basis Data', 'Pemrograman Web', 'Jaringan'] },
      links: [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]],
      text: 'Banyak record di tabel A bisa berhubungan dengan banyak record di tabel B, dan sebaliknya.',
      example: 'Seorang siswa mengambil banyak mata pelajaran, dan satu mata pelajaran diikuti banyak siswa.',
      impl: 'Buat tabel penghubung (enrollments) berisi student_id dan course_id. Keduanya menjadi Foreign Key, dan pasangannya menjadi Primary Key. Relasi M:N pun terurai menjadi dua relasi 1:N.'
    }
  };
  const svgEl = (tag, attrs) => { const e = document.createElementNS(SVG_NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); return e; };

  function initRelationships() {
    const host = $('#rv-diagram');
    if (!host) return;
    const info = $('#rv-info'), junction = $('#rv-junction'), jTable = $('#rv-junction-table'), now = $('#rv-now');
    const chips = document.querySelectorAll('[data-rel]');
    const ROW = 54;
    // Two geometries: the diagram is redrawn (not shrunk) when the box gets narrow, so labels stay readable on phones.
    const LAYOUTS = {
      wide: { W: 560, nodeW: 160, lx: 40, rx: 360 },
      narrow: { W: 320, nodeW: 126, lx: 2, rx: 192 }
    };
    const HINT = 'Arahkan kursor, ketuk, atau fokus dengan keyboard ke satu record untuk melihat hubungannya.';
    let key = 'one-to-many', layout = null, pinned = null;
    const layoutFor = () => (host.clientWidth && host.clientWidth < 480 ? 'narrow' : 'wide');

    function draw() {
      const r = RELS[key];
      layout = layoutFor();
      const L = LAYOUTS[layout];
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.rel === key)));
      const n = Math.max(r.left.items.length, r.right.items.length);
      const H = 44 + n * ROW;
      const yOf = (count, i) => 44 + ((n - count) * ROW) / 2 + i * ROW;
      const svg = svgEl('svg', { viewBox: `0 0 ${L.W} ${H}`, class: 'rel-svg', role: 'group', 'aria-label': `Diagram relasi ${r.label}. ${r.example}` });
      const t1 = svgEl('text', { x: L.lx, y: 22, class: 'rel-title' }); t1.textContent = r.left.title;
      const t2 = svgEl('text', { x: L.rx + L.nodeW, y: 22, class: 'rel-title', 'text-anchor': 'end' }); t2.textContent = r.right.title;
      svg.append(t1, t2);
      const x1 = L.lx + L.nodeW, mid = (x1 + L.rx) / 2;
      const links = r.links.map(([a, b]) => {
        const y1 = yOf(r.left.items.length, a) + 19, y2 = yOf(r.right.items.length, b) + 19;
        const path = svgEl('path', { d: `M${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${L.rx} ${y2}`, class: 'rel-link' });
        svg.appendChild(path);
        return { a, b, path };
      });
      const nodes = [];
      [['L', r.left, L.lx], ['R', r.right, L.rx]].forEach(([side, col, x]) => {
        col.items.forEach((label, i) => {
          const y = yOf(col.items.length, i);
          const g = svgEl('g', { class: 'rel-node', tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': `${col.title}: ${label}` });
          g.appendChild(svgEl('rect', { x, y, width: L.nodeW, height: 38, rx: 8 }));
          const t = svgEl('text', { x: x + L.nodeW / 2, y: y + 24, 'text-anchor': 'middle' }); t.textContent = label;
          g.appendChild(t);
          svg.appendChild(g);
          nodes.push({ g, side, i, label });
        });
      });

      let hovered = null;
      const sameAs = (a, b) => a && b && a.side === b.side && a.i === b.i;
      const peers = at => links.filter(l => (at.side === 'L' ? l.a : l.b) === at.i);
      function paint() {
        const act = hovered || pinned;
        const on = act ? peers(act) : [];
        svg.classList.toggle('has-focus', !!act);
        links.forEach(l => l.path.classList.toggle('on', on.includes(l)));
        nodes.forEach(nd => {
          nd.g.classList.toggle('on', !!act && (sameAs(nd, act) || on.some(l => (nd.side === 'L' ? l.a : l.b) === nd.i)));
          nd.g.setAttribute('aria-pressed', String(sameAs(nd, pinned)));
        });
        if (!act) { now.textContent = HINT; return; }
        const me = nodes.find(nd => sameAs(nd, act));
        const others = on.map(l => (act.side === 'L' ? r.right.items[l.b] : r.left.items[l.a]));
        now.textContent = others.length ? `${me.label} terhubung ke: ${others.join(', ')}.` : `${me.label} belum terhubung ke record mana pun.`;
      }
      nodes.forEach(nd => {
        const at = { side: nd.side, i: nd.i };
        nd.g.addEventListener('mouseenter', () => { hovered = at; paint(); });
        nd.g.addEventListener('mouseleave', () => { hovered = null; paint(); });
        nd.g.addEventListener('focus', () => { hovered = at; paint(); });
        nd.g.addEventListener('blur', () => { hovered = null; paint(); });
        const toggle = () => { pinned = sameAs(at, pinned) ? null : at; paint(); };
        nd.g.addEventListener('click', toggle);
        nd.g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
          if (e.key === 'Escape' && pinned) { pinned = null; paint(); }
        });
      });
      svg.addEventListener('click', e => { if (!e.target.closest('.rel-node') && pinned) { pinned = null; paint(); } });
      host.textContent = '';
      host.appendChild(svg);
      paint();

      info.innerHTML = `<dt>Notasi</dt><dd class="rel-notation">${r.notation}</dd><dt>Penjelasan</dt><dd>${r.text}</dd><dt>Contoh</dt><dd>${r.example}</dd><dt>Implementasi</dt><dd>${r.impl}</dd>`;
      if (key === 'many-to-many') {
        junction.hidden = false;
        renderTable(jTable, ['student_id', 'course_id'], r.links.map(([a, b]) => ({ student_id: a + 1, course_id: b + 1 })));
      } else junction.hidden = true;
    }
    chips.forEach(c => c.addEventListener('click', () => { key = c.dataset.rel; pinned = null; draw(); }));
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (layout && layoutFor() !== layout) draw(); }).observe(host);
    draw();
  }

  /* =========================================================
     4. SQL QUERY SIMULATOR
     ========================================================= */
  const EXAMPLES = {
    select: 'SELECT name, class FROM students;',
    where: "SELECT * FROM students WHERE class = 'X RPL';",
    order: 'SELECT * FROM students ORDER BY age DESC;',
    insert: "INSERT INTO students (name, class, age) VALUES ('Fajar', 'X MM', 16);",
    update: "UPDATE students SET class = 'XI RPL' WHERE id = 2;",
    delete: 'DELETE FROM students WHERE id = 3;'
  };

  function initSqlSimulator() {
    const input = $('#sql-input');
    if (!input) return;
    const msg = $('#sql-msg'), result = $('#sql-result'), state = $('#sql-table'), diff = $('#sql-diff'), explainBox = $('#sql-explain');
    const chips = document.querySelectorAll('[data-example]');
    const sig = r => JSON.stringify(r);
    let mark = { fresh: new Set(), changed: new Set() };       // rows touched by the last statement, matched by value

    const refresh = () => renderTable(state, DBSql.columns(), DBSql.rows(), {
      rowClass: r => (mark.fresh.has(sig(r)) ? 'is-new' : mark.changed.has(sig(r)) ? 'is-changed' : '')
    });
    function showExplain(sql) {
      const parts = sql ? DBSql.explain(sql) : [];
      explainBox.hidden = !parts.length;
      if (!parts.length) return;
      explainBox.innerHTML = '<h3>Cara membaca query ini</h3>' + parts.map(p =>
        `<div class="explain-row${p.warn ? ' is-warn' : ''}"><span class="explain-kw" translate="no">${esc(p.kw)}</span><span class="explain-code" translate="no">${esc(p.code)}</span><span class="explain-gloss">${esc(p.gloss)}</span></div>`).join('');
    }
    function run() {
      const before = DBSql.rows();
      const res = DBSql.run(input.value);
      const after = DBSql.rows();
      mark = { fresh: new Set(), changed: new Set() };
      diff.hidden = true;
      if (res.ok && res.type === 'insert') {
        after.slice(before.length).forEach(r => mark.fresh.add(sig(r)));
        diff.hidden = false; diff.textContent = 'Record baru disorot emas pada tabel di atas.';
      } else if (res.ok && res.type === 'update' && res.affected) {
        after.forEach((r, i) => { if (before[i] && sig(r) !== sig(before[i])) mark.changed.add(sig(r)); });
        diff.hidden = false; diff.textContent = `${mark.changed.size} record yang berubah disorot merah muda pada tabel di atas.`;
      } else if (res.ok && res.type === 'delete' && res.affected) {
        const gone = before.filter(b => !after.some(a => sig(a) === sig(b)));
        diff.hidden = false; diff.textContent = `Record yang baru dihapus: ${gone.map(g => `id ${g.id} (${g.name})`).join(', ')}. Tekan Reset Data untuk mengembalikannya.`;
      }
      showSqlResult(res, msg, result);
      refresh();
      showExplain(res.ok ? input.value : '');
    }
    chips.forEach(ch => ch.addEventListener('click', () => {
      input.value = EXAMPLES[ch.dataset.example];
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === ch)));
      msg.className = 'msg'; msg.textContent = 'Contoh dimuat. Tekan Jalankan untuk menjalankannya.';
      result.textContent = '';
      setResultVisible(result, false);
      explainBox.hidden = true;
      input.focus();
    }));
    input.addEventListener('input', () => chips.forEach(c => c.setAttribute('aria-pressed', 'false')));
    $('#sql-run').addEventListener('click', run);
    input.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#sql-reset').addEventListener('click', () => {
      DBSql.reset();
      mark = { fresh: new Set(), changed: new Set() };
      diff.hidden = true; explainBox.hidden = true;
      refresh();
      result.textContent = '';
      setResultVisible(result, false);
      setMsg(msg, true, 'Data tabel students dikembalikan ke kondisi awal.');
    });
    refresh();
    run();
  }

  /* =========================================================
     5. TOOL SWITCHER (tabs)
     ========================================================= */
  function initTools() {
    const tabs = [...document.querySelectorAll('[data-tool]')];
    if (!tabs.length) return;
    const ids = tabs.map(t => t.dataset.tool);
    function open(id, scroll) {
      if (!ids.includes(id)) id = ids[0];
      tabs.forEach(t => { const on = t.dataset.tool === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      ids.forEach(i => { $('#panel-' + i).hidden = i !== id; });
      if (scroll) $('#panel-' + id).scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    tabs.forEach(t => {
      t.addEventListener('click', () => { open(t.dataset.tool, true); history.replaceState(null, '', '#' + t.dataset.tool); });
      t.addEventListener('keydown', e => {
        const i = tabs.indexOf(t);
        let n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); tabs[n].focus(); tabs[n].click(); }
      });
    });
    window.addEventListener('hashchange', () => {
      const id = location.hash.slice(1);
      if (ids.includes(id)) open(id, true);
    });
    const initial = location.hash.slice(1);
    open(initial, ids.includes(initial));
  }

  initTableViewer();
  initKeyExplorer();
  initRelationships();
  initSqlSimulator();
  initTools();
})();

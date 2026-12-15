/* ==========================================================
   Lumbung — playground.js
   1) DBSql: a tiny SQL engine simulated in JavaScript (NOT a real database)
   2) Playground tools: Table Viewer, Key Explorer, Relationship Visualizer, SQL Simulator
   3) Mini SQL widget on the home page
   ========================================================== */
(function (root) {
  'use strict';

  /* =========================================================
     1. SQL ENGINE (single table: students)
     ========================================================= */
  const TABLE = 'students';
  const COLUMNS = [
    { name: 'id', type: 'number' },
    { name: 'name', type: 'string' },
    { name: 'class', type: 'string' },
    { name: 'age', type: 'number' }
  ];
  const SEED = [
    { id: 1, name: 'Andi', class: 'X RPL', age: 16 },
    { id: 2, name: 'Budi', class: 'X TKJ', age: 16 },
    { id: 3, name: 'Citra', class: 'X RPL', age: 15 },
    { id: 4, name: 'Dewi', class: 'X MM', age: 16 },
    { id: 5, name: 'Eko', class: 'X TKJ', age: 17 },
    { id: 6, name: 'Fani', class: 'X MM', age: 15 }
  ];
  let data = SEED.map(r => ({ ...r }));

  class SqlError extends Error {}
  const fail = msg => { throw new SqlError(msg); };
  const show = t => (t.type === 'str' ? `'${t.value}'` : String(t.value));

  function tokenize(sql) {
    const out = [];
    let i = 0;
    while (i < sql.length) {
      const c = sql[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; continue; }
      if (c === "'") {
        let j = i + 1, s = '';
        while (j < sql.length) {
          if (sql[j] === "'") { if (sql[j + 1] === "'") { s += "'"; j += 2; continue; } break; }
          s += sql[j++];
        }
        if (j >= sql.length) fail("Teks belum ditutup. Pastikan nilai teks diapit tanda kutip tunggal, contoh: 'Andi'.");
        out.push({ type: 'str', value: s });
        i = j + 1; continue;
      }
      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < sql.length && /[0-9.]/.test(sql[j])) j++;
        const num = Number(sql.slice(i, j));
        if (Number.isNaN(num)) fail(`Angka "${sql.slice(i, j)}" tidak valid. Tulis angka tanpa tanda titik ganda, contoh: 16.`);
        out.push({ type: 'num', value: num });
        i = j; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
        out.push({ type: 'id', value: sql.slice(i, j) });
        i = j; continue;
      }
      const two = sql.slice(i, i + 2);
      if (['<=', '>=', '<>', '!='].includes(two)) { out.push({ type: 'sym', value: two }); i += 2; continue; }
      if ('(),*=<>;'.includes(c)) { out.push({ type: 'sym', value: c }); i++; continue; }
      if ('‘’“”'.includes(c)) fail("Tanda kutip melengkung (‘ ’ atau “ ”) tidak dikenali. Ini sering muncul saat menyalin teks dari dokumen. Ketik ulang memakai tanda kutip tunggal lurus (').");
      if (c === '"') fail('Tanda kutip ganda (") tidak dipakai untuk nilai teks. Gunakan tanda kutip tunggal, contoh: \'Andi\'.');
      fail(`Karakter "${c}" tidak dikenali dalam perintah SQL.`);
    }
    return out;
  }

  function likeRegex(pattern) {
    const esc = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
    return new RegExp('^' + esc + '$', 'i');
  }

  function parse(sql) {
    const tokens = tokenize(sql);
    if (!tokens.length) fail('Query masih kosong. Tulis perintah SQL, misalnya: SELECT * FROM students;');
    let p = 0;
    const peek = () => tokens[p];
    const kw = t => (t && t.type === 'id' ? t.value.toUpperCase() : null);
    const isKw = w => kw(peek()) === w;
    const acceptKw = w => { if (isKw(w)) { p++; return true; } return false; };
    const isSym = s => peek() && peek().type === 'sym' && peek().value === s;
    const acceptSym = s => { if (isSym(s)) { p++; return true; } return false; };
    const near = () => (peek() ? ` Ditemukan: "${show(peek())}".` : ' Perintah berakhir terlalu cepat.');
    const expectKw = (w, hint) => { if (!acceptKw(w)) fail(hint || `Sintaks tidak sesuai: seharusnya ada ${w} di sini.${near()}`); };
    const expectSym = (s, hint) => { if (!acceptSym(s)) fail(hint || `Sintaks tidak sesuai: seharusnya ada "${s}" di sini.${near()}`); };

    function column() {
      const t = peek();
      if (!t || t.type !== 'id') fail(`Nama kolom diharapkan di sini.${near()}`);
      if (['FROM', 'WHERE', 'SET', 'VALUES', 'ORDER', 'AND', 'OR'].includes(kw(t))) fail(`Nama kolom belum ditulis sebelum ${kw(t)}. Gunakan * atau nama kolom: ${COLUMNS.map(c => c.name).join(', ')}.`);
      const col = COLUMNS.find(c => c.name === t.value.toLowerCase());
      if (!col) fail(`Kolom "${t.value}" tidak ada di tabel ${TABLE}. Kolom yang tersedia: ${COLUMNS.map(c => c.name).join(', ')}.`);
      p++;
      return col;
    }
    function tableName() {
      const t = peek();
      if (!t || t.type !== 'id') fail('Nama tabel diharapkan di sini. Contoh: students.');
      if (t.value.toLowerCase() !== TABLE) fail(`Tabel "${t.value}" tidak ditemukan. Tabel yang tersedia di simulator: ${TABLE}.`);
      p++;
    }
    function value(col) {
      const t = peek();
      if (!t) fail('Nilai diharapkan di sini, tetapi perintah sudah berakhir.');
      if (t.type === 'id' && kw(t) === 'NULL') { p++; return null; }
      if (t.type === 'str') {
        if (col && col.type === 'number') fail(`Kolom "${col.name}" bertipe angka, jadi tulis tanpa tanda kutip. Contoh: ${col.name} = 16.`);
        p++; return t.value;
      }
      if (t.type === 'num') {
        if (col && col.type === 'string') fail(`Kolom "${col.name}" bertipe teks, jadi apit nilainya dengan tanda kutip tunggal. Contoh: ${col.name} = 'Andi'.`);
        p++; return t.value;
      }
      fail(`Nilai tidak valid. Teks harus diapit tanda kutip tunggal ('...') dan angka ditulis tanpa kutip.${near()}`);
    }

    function orExpr() {
      let left = andExpr();
      while (acceptKw('OR')) { const a = left, b = andExpr(); left = r => a(r) || b(r); }
      return left;
    }
    function andExpr() {
      let left = primary();
      while (acceptKw('AND')) { const a = left, b = primary(); left = r => a(r) && b(r); }
      return left;
    }
    function primary() {
      if (acceptSym('(')) { const e = orExpr(); expectSym(')', 'Tanda kurung buka "(" belum ditutup dengan ")".'); return e; }
      const col = column();
      if (acceptKw('IS')) {
        const neg = acceptKw('NOT');
        expectKw('NULL', 'Setelah IS gunakan NULL atau NOT NULL. Contoh: age IS NULL.');
        return r => (r[col.name] == null) !== neg;
      }
      if (acceptKw('LIKE')) {
        if (col.type !== 'string') fail(`LIKE hanya untuk kolom teks, sedangkan "${col.name}" bertipe angka.`);
        const t = peek();
        if (!t || t.type !== 'str') fail("LIKE harus diikuti teks dalam tanda kutip tunggal, misalnya name LIKE 'A%'.");
        p++;
        const re = likeRegex(t.value);
        return r => r[col.name] != null && re.test(String(r[col.name]));
      }
      const t = peek();
      if (!t || t.type !== 'sym' || !['=', '!=', '<>', '<', '>', '<=', '>='].includes(t.value)) {
        fail(`Setelah kolom "${col.name}" diperlukan operator pembanding (=, !=, <, >, <=, >=, LIKE, atau IS NULL).${near()}`);
      }
      p++;
      const op = t.value;
      const v = value(col);
      if (v === null) fail('Untuk memeriksa nilai kosong gunakan IS NULL atau IS NOT NULL, bukan "=".');
      const norm = x => (typeof x === 'string' ? x.toLowerCase() : x);
      const y = norm(v);
      return r => {
        const a = r[col.name];
        if (a == null) return false;
        const x = norm(a);
        switch (op) {
          case '=': return x === y;
          case '!=': case '<>': return x !== y;
          case '<': return x < y;
          case '>': return x > y;
          case '<=': return x <= y;
          default: return x >= y;
        }
      };
    }

    function selectStmt() {
      let cols;
      if (acceptSym('*')) cols = COLUMNS.map(c => c.name);
      else { cols = [column().name]; while (acceptSym(',')) cols.push(column().name); }
      expectKw('FROM', `Sintaks tidak sesuai: setelah daftar kolom harus ada FROM. Contoh: SELECT ${cols.join(', ')} FROM ${TABLE};`);
      tableName();
      let where = null; const order = [];
      if (acceptKw('WHERE')) where = orExpr();
      if (acceptKw('ORDER')) {
        expectKw('BY', 'Setelah ORDER harus ada BY. Contoh: ORDER BY age DESC.');
        do {
          const c = column();
          let dir = 'ASC';
          if (acceptKw('DESC')) dir = 'DESC'; else acceptKw('ASC');
          order.push({ col: c.name, dir });
        } while (acceptSym(','));
      }
      return { type: 'select', cols, where, order };
    }
    function insertStmt() {
      expectKw('INTO', "Setelah INSERT harus ada INTO. Contoh: INSERT INTO students (name, class, age) VALUES ('Fajar', 'X MM', 16);");
      tableName();
      let cols = null;
      if (acceptSym('(')) {
        cols = [column()];
        while (acceptSym(',')) cols.push(column());
        expectSym(')', 'Daftar kolom belum ditutup dengan ")".');
        if (new Set(cols.map(c => c.name)).size !== cols.length) fail('Ada kolom yang ditulis dua kali pada daftar kolom INSERT.');
      }
      expectKw('VALUES', "Setelah nama tabel/daftar kolom harus ada VALUES. Contoh: ... VALUES ('Fajar', 'X MM', 16);");
      const target = cols || COLUMNS;
      const rows = [];
      do {
        expectSym('(', 'Nilai harus ditulis di dalam tanda kurung: VALUES (...).');
        const vals = [value(target[0])];
        while (acceptSym(',')) vals.push(value(target[vals.length]));
        expectSym(')', 'Daftar nilai belum ditutup dengan ")".');
        if (vals.length !== target.length) fail(`Jumlah kolom (${target.length}) dan jumlah nilai (${vals.length}) harus sama.`);
        rows.push(vals);
      } while (acceptSym(','));
      return { type: 'insert', cols: target.map(c => c.name), values: rows };
    }
    function updateStmt() {
      tableName();
      expectKw('SET', 'Setelah nama tabel harus ada SET. Contoh: UPDATE students SET class = \'XI RPL\' WHERE id = 2;');
      const sets = [];
      do {
        const c = column();
        expectSym('=', `Gunakan "=" setelah nama kolom. Contoh: SET ${c.name} = ...`);
        sets.push({ col: c.name, val: value(c) });
      } while (acceptSym(','));
      let where = null;
      if (acceptKw('WHERE')) where = orExpr();
      return { type: 'update', sets, where };
    }
    function deleteStmt() {
      expectKw('FROM', 'Setelah DELETE harus ada FROM. Contoh: DELETE FROM students WHERE id = 3;');
      tableName();
      let where = null;
      if (acceptKw('WHERE')) where = orExpr();
      return { type: 'delete', where };
    }

    const first = kw(peek());
    p++;
    let stmt;
    switch (first) {
      case 'SELECT': stmt = selectStmt(); break;
      case 'INSERT': stmt = insertStmt(); break;
      case 'UPDATE': stmt = updateStmt(); break;
      case 'DELETE': stmt = deleteStmt(); break;
      default:
        fail(first
          ? `Perintah "${first}" belum didukung. Simulator ini mendukung: SELECT, INSERT, UPDATE, DELETE.`
          : 'Query harus diawali kata kunci SQL, misalnya SELECT, INSERT, UPDATE, atau DELETE.');
    }
    const hadSemicolon = acceptSym(';');
    if (p < tokens.length) {
      if (hadSemicolon) fail('Simulator menjalankan satu perintah dalam satu waktu. Hapus perintah setelah titik koma.');
      if (isKw('WHERE')) fail('WHERE harus ditulis sebelum ORDER BY dan hanya boleh muncul satu kali. Urutan: SELECT … FROM … WHERE … ORDER BY …');
      fail(`Ada teks yang tidak dikenali setelah akhir perintah: "${show(peek())}". Periksa urutan klausa dan tanda koma.`);
    }
    return stmt;
  }

  function execute(stmt) {
    const matches = r => !stmt.where || stmt.where(r);
    if (stmt.type === 'select') {
      const out = data.filter(matches);
      out.sort((a, b) => {
        for (const o of stmt.order) {
          const x = a[o.col], y = b[o.col];
          let c;
          if (x == null && y == null) c = 0;
          else if (x == null) c = -1;
          else if (y == null) c = 1;
          else if (typeof x === 'number') c = x - y;
          else c = String(x).localeCompare(String(y), 'id', { sensitivity: 'base' });
          if (c) return o.dir === 'DESC' ? -c : c;
        }
        return 0;
      });
      const rows = out.map(r => Object.fromEntries(stmt.cols.map(c => [c, r[c]])));
      return { ok: true, type: 'select', columns: stmt.cols, rows, message: rows.length ? `${rows.length} record ditampilkan.` : 'Query valid, tetapi tidak ada record yang cocok dengan kondisi.' };
    }
    if (stmt.type === 'insert') {
      const all = data.map(r => ({ ...r }));
      stmt.values.forEach(vals => {
        const row = { id: null, name: null, class: null, age: null };
        stmt.cols.forEach((c, i) => { row[c] = vals[i]; });
        if (row.id == null) row.id = Math.max(0, ...all.map(r => r.id)) + 1;
        else if (!Number.isInteger(row.id)) fail('Gagal: id harus berupa bilangan bulat.');
        else if (all.some(r => r.id === row.id)) fail(`Gagal: id ${row.id} sudah dipakai. Primary Key harus unik. Gunakan id lain, atau hilangkan kolom id agar dibuat otomatis.`);
        if (row.name == null || row.name === '') fail('Gagal: kolom name wajib diisi (NOT NULL).');
        if (row.age != null && !Number.isInteger(row.age)) fail('Gagal: kolom age harus berupa bilangan bulat, contoh: 16.');
        all.push(row);
      });
      data = all;
      return { ok: true, type: 'insert', columns: [], rows: [], affected: stmt.values.length, message: `${stmt.values.length} record berhasil ditambahkan. Lihat tabel di bawah untuk isi terbaru.` };
    }
    if (stmt.type === 'update') {
      const targets = data.filter(matches);
      const changes = Object.fromEntries(stmt.sets.map(s => [s.col, s.val]));
      if ('id' in changes) {
        if (changes.id == null || !Number.isInteger(changes.id)) fail('Gagal: Primary Key id tidak boleh kosong dan harus berupa bilangan bulat.');
        if (targets.length > 1) fail('Gagal: mengubah id untuk lebih dari satu record akan membuat Primary Key kembar.');
      }
      if ('name' in changes && (changes.name == null || changes.name === '')) fail('Gagal: kolom name tidak boleh kosong (NOT NULL).');
      if ('age' in changes && changes.age != null && !Number.isInteger(changes.age)) fail('Gagal: kolom age harus berupa bilangan bulat, contoh: 16.');
      const next = data.map(r => (targets.includes(r) ? { ...r, ...changes } : r));
      if (new Set(next.map(r => r.id)).size !== next.length) fail(`Gagal: id ${changes.id} sudah dipakai record lain. Primary Key harus unik.`);
      data = next;
      const n = targets.length;
      let message = n ? `${n} record berhasil diperbarui.` : 'Query valid, tetapi tidak ada record yang cocok dengan kondisi WHERE, jadi tidak ada data yang berubah.';
      if (!stmt.where) message += ' Peringatan: tanpa WHERE, semua record ikut berubah.';
      return { ok: true, type: 'update', columns: [], rows: [], affected: n, message };
    }
    const keep = data.filter(r => !matches(r));
    const n = data.length - keep.length;
    data = keep;
    let message = n ? `${n} record berhasil dihapus.` : 'Query valid, tetapi tidak ada record yang cocok dengan kondisi WHERE, jadi tidak ada data yang dihapus.';
    if (!stmt.where) message += ' Peringatan: tanpa WHERE, semua record terhapus.';
    return { ok: true, type: 'delete', columns: [], rows: [], affected: n, message };
  }

  root.DBSql = {
    run(sql) {
      try { return execute(parse(String(sql))); }
      catch (e) { if (e instanceof SqlError) return { ok: false, message: e.message }; throw e; }
    },
    rows() { return data.map(r => ({ ...r })); },
    columns() { return COLUMNS.map(c => c.name); },
    reset() { data = SEED.map(r => ({ ...r })); }
  };

  if (typeof document === 'undefined') return;

  /* =========================================================
     2. UI HELPERS
     ========================================================= */
  const $ = (s, c) => (c || document).querySelector(s);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function renderTable(table, columns, rows) {
    table.textContent = '';
    const hr = table.createTHead().insertRow();
    columns.forEach(c => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; hr.appendChild(th); });
    const tb = table.createTBody();
    rows.forEach(r => {
      const tr = tb.insertRow();
      columns.forEach(c => { const td = tr.insertCell(); td.textContent = r[c] == null ? 'NULL' : r[c]; if (r[c] == null) td.className = 'is-null'; });
    });
    if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = columns.length || 1; td.className = 'is-empty'; td.textContent = '(0 record)'; }
  }
  function setMsg(el, ok, text) {
    el.className = 'msg ' + (ok ? 'msg-ok' : 'msg-error');
    el.textContent = (ok ? 'Berhasil: ' : 'Error: ') + text;
  }
  /* Shows the message, and the result table only for SELECT (other commands change the data instead). */
  function showSqlResult(res, msgEl, tableEl) {
    setMsg(msgEl, res.ok, res.message);
    const hasRows = res.ok && res.type === 'select';
    if (hasRows) renderTable(tableEl, res.columns, res.rows);
    else tableEl.textContent = '';
    setResultVisible(tableEl, hasRows);
  }
  function setResultVisible(tableEl, visible) {
    const wrap = tableEl.closest('[data-result-wrap]') || tableEl.parentElement;
    wrap.hidden = !visible;
  }

  /* =========================================================
     3. TABLE VIEWER
     ========================================================= */
  function initTableViewer() {
    const table = $('#tv-table');
    if (!table) return;
    const FIELDS = ['id', 'name', 'class', 'age'];
    const note = $('#tv-note'), msg = $('#tv-msg'), count = $('#tv-count'), form = $('#tv-form');
    let rows = SEED.map(r => ({ ...r }));
    let sel = null;

    function explain() {
      if (!sel) { note.textContent = 'Klik nama kolom (field) atau salah satu baris (record) untuk melihat penjelasannya.'; return; }
      if (sel.type === 'field') {
        note.textContent = `Field "${sel.key}" adalah satu kolom. Ia menyimpan satu jenis data (${sel.key === 'id' || sel.key === 'age' ? 'angka' : 'teks'}) untuk semua record. Pada tabel ini ada ${rows.length} nilai di field ini.`;
      } else {
        const r = rows.find(x => x.id === sel.key);
        note.textContent = `Record dengan id ${r.id} adalah satu baris: kumpulan nilai lengkap tentang satu siswa (${FIELDS.map(f => `${f} = ${r[f]}`).join(', ')}).`;
      }
    }
    function draw() {
      table.textContent = '';
      const head = table.createTHead().insertRow();
      FIELDS.forEach(f => {
        const th = document.createElement('th');
        th.scope = 'col';
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'th-btn'; b.textContent = f;
        const on = sel && sel.type === 'field' && sel.key === f;
        b.setAttribute('aria-pressed', String(!!on));
        b.addEventListener('click', () => { sel = { type: 'field', key: f }; draw(); });
        th.appendChild(b);
        if (on) th.classList.add('is-hl');
        head.appendChild(th);
      });
      const act = document.createElement('th'); act.scope = 'col'; act.textContent = 'action'; head.appendChild(act);
      const tb = table.createTBody();
      rows.forEach(r => {
        const tr = tb.insertRow();
        tr.tabIndex = 0;
        FIELDS.forEach(f => {
          const td = tr.insertCell(); td.textContent = r[f];
          if (sel && sel.type === 'field' && sel.key === f) td.classList.add('is-hl');
        });
        if (sel && sel.type === 'record' && sel.key === r.id) { tr.classList.add('is-hl'); tr.setAttribute('aria-current', 'true'); }
        const pick = () => { sel = { type: 'record', key: r.id }; draw(); };
        tr.addEventListener('click', pick);
        tr.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === tr) { e.preventDefault(); pick(); } });
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'btn-del'; del.textContent = 'Delete';
        del.setAttribute('aria-label', `Delete record id ${r.id} (${r.name})`);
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
      if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = FIELDS.length + 1; td.className = 'is-empty'; td.textContent = 'Tabel kosong. Tambahkan record baru atau tekan Reset Table.'; }
      count.textContent = `students: ${FIELDS.length} fields, ${rows.length} records`;
      explain();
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
    $('#tv-reset').addEventListener('click', () => { rows = SEED.map(r => ({ ...r })); sel = null; setMsg(msg, true, 'Tabel dikembalikan ke data awal.'); draw(); });
    draw();
  }

  /* =========================================================
     4. KEY EXPLORER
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
    function draw() {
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
        tr.tabIndex = 0;
        sCols.forEach(k => {
          const td = tr.insertCell(); td.textContent = s[k];
          if (mode === 'pk' && k === 'student_id') td.classList.add('is-hl');
          if (mode === 'fk' && k === 'class_id') td.classList.add('is-hl-rose');
        });
        if (mode === 'link' && s.student_id === picked) tr.classList.add('is-hl-rose');
        const pick = () => { picked = s.student_id; mode = 'link'; sync(); };
        tr.addEventListener('click', pick);
        tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });
      chips.forEach(ch => ch.setAttribute('aria-pressed', String(ch.dataset.keMode === mode)));
      note.textContent = explain();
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
    function sync() { draw(); }
    chips.forEach(ch => ch.addEventListener('click', () => {
      mode = ch.dataset.keMode;
      if (mode === 'link' && picked === null) picked = students[0] ? students[0].student_id : null;
      sync();
    }));
    $('#ke-form').addEventListener('submit', e => {
      e.preventDefault();
      const sid = Number($('#ke-sid').value), cid = Number($('#ke-cid').value), name = $('#ke-name').value.trim();
      if (!Number.isInteger(sid) || !Number.isInteger(cid) || sid < 1 || cid < 1 || $('#ke-sid').value === '' || $('#ke-cid').value === '') { setMsg(msg, false, 'student_id dan class_id harus berupa bilangan bulat positif (1, 2, 3, ...).'); return; }
      if (!name) { setMsg(msg, false, 'Kolom name wajib diisi.'); return; }
      if (students.some(s => s.student_id === sid)) { setMsg(msg, false, `Ditolak: Primary Key ${sid} sudah ada di tabel students. Primary Key harus unik.`); return; }
      if (!CLASSES.some(c => c.class_id === cid)) { setMsg(msg, false, `Ditolak: class_id ${cid} tidak ada di tabel classes. Foreign Key harus merujuk ke Primary Key yang ada (referential integrity). Pilih 1, 2, atau 3.`); return; }
      students.push({ student_id: sid, name, class_id: cid });
      picked = sid; mode = 'link';
      setMsg(msg, true, `Diterima: ${name} ditambahkan dengan student_id ${sid} dan class_id ${cid}. Primary Key unik dan Foreign Key valid. Ubah student_id sebelum mencoba lagi.`);
      $('#ke-sid').value = sid + 1;
      sync();
    });
    $('#ke-reset').addEventListener('click', () => { students = SEED_S.map(r => ({ ...r })); mode = 'none'; picked = null; $('#ke-sid').value = 105; $('#ke-cid').value = 2; setMsg(msg, true, 'Tabel dikembalikan ke data awal.'); sync(); });
    draw();
  }

  /* =========================================================
     5. RELATIONSHIP VISUALIZER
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
    const info = $('#rv-info'), junction = $('#rv-junction'), jTable = $('#rv-junction-table');
    const chips = document.querySelectorAll('[data-rel]');
    const ROW = 54, W = 560;

    function draw(key) {
      const r = RELS[key];
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.rel === key)));
      const n = Math.max(r.left.items.length, r.right.items.length);
      const H = 44 + n * ROW;
      const yOf = (count, i) => 44 + ((n - count) * ROW) / 2 + i * ROW;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'rel-svg', role: 'group', 'aria-label': `Diagram relasi ${r.label}. ${r.example}` });
      const t1 = svgEl('text', { x: 40, y: 22, class: 'rel-title' }); t1.textContent = r.left.title;
      const t2 = svgEl('text', { x: 520, y: 22, class: 'rel-title', 'text-anchor': 'end' }); t2.textContent = r.right.title;
      svg.append(t1, t2);
      const links = r.links.map(([a, b]) => {
        const y1 = yOf(r.left.items.length, a) + 19, y2 = yOf(r.right.items.length, b) + 19;
        const path = svgEl('path', { d: `M200 ${y1} C 280 ${y1}, 280 ${y2}, 360 ${y2}`, class: 'rel-link' });
        svg.appendChild(path);
        return { a, b, path };
      });
      const nodes = [];
      [['L', r.left, 40], ['R', r.right, 360]].forEach(([side, col, x]) => {
        col.items.forEach((label, i) => {
          const y = yOf(col.items.length, i);
          const g = svgEl('g', { class: 'rel-node', tabindex: 0, role: 'img', 'aria-label': `${col.title}: ${label}` });
          g.appendChild(svgEl('rect', { x, y, width: 160, height: 38, rx: 8 }));
          const t = svgEl('text', { x: x + 80, y: y + 24, 'text-anchor': 'middle' }); t.textContent = label;
          g.appendChild(t);
          svg.appendChild(g);
          nodes.push({ g, side, i });
        });
      });
      const focusOn = (side, i) => {
        svg.classList.add('has-focus');
        const on = links.filter(l => (side === 'L' ? l.a : l.b) === i);
        links.forEach(l => l.path.classList.toggle('on', on.includes(l)));
        nodes.forEach(nd => nd.g.classList.toggle('on', (nd.side === side && nd.i === i) || on.some(l => (nd.side === 'L' ? l.a : l.b) === nd.i)));
      };
      const focusOff = () => { svg.classList.remove('has-focus'); links.forEach(l => l.path.classList.remove('on')); nodes.forEach(nd => nd.g.classList.remove('on')); };
      nodes.forEach(nd => {
        ['mouseenter', 'focus'].forEach(ev => nd.g.addEventListener(ev, () => focusOn(nd.side, nd.i)));
        ['mouseleave', 'blur'].forEach(ev => nd.g.addEventListener(ev, focusOff));
      });
      host.textContent = '';
      host.appendChild(svg);

      info.innerHTML = `<dt>Notasi</dt><dd class="rel-notation">${r.notation}</dd><dt>Penjelasan</dt><dd>${r.text}</dd><dt>Contoh</dt><dd>${r.example}</dd><dt>Implementasi</dt><dd>${r.impl}</dd>`;

      if (key === 'many-to-many') {
        junction.hidden = false;
        renderTable(jTable, ['student_id', 'course_id'], r.links.map(([a, b]) => ({ student_id: a + 1, course_id: b + 1 })));
      } else junction.hidden = true;
    }
    chips.forEach(c => c.addEventListener('click', () => draw(c.dataset.rel)));
    draw('one-to-many');
  }

  /* =========================================================
     6. SQL QUERY SIMULATOR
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
    const msg = $('#sql-msg'), result = $('#sql-result'), state = $('#sql-table');
    const chips = document.querySelectorAll('[data-example]');
    const refresh = () => renderTable(state, DBSql.columns(), DBSql.rows());
    const run = () => { showSqlResult(DBSql.run(input.value), msg, result); refresh(); };
    chips.forEach(ch => ch.addEventListener('click', () => {
      input.value = EXAMPLES[ch.dataset.example];
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === ch)));
      msg.className = 'msg'; msg.textContent = 'Contoh dimuat. Tekan Jalankan untuk menjalankannya.';
      result.textContent = '';
      setResultVisible(result, false);
      input.focus();
    }));
    input.addEventListener('input', () => chips.forEach(c => c.setAttribute('aria-pressed', 'false')));
    $('#sql-run').addEventListener('click', run);
    input.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#sql-reset').addEventListener('click', () => { DBSql.reset(); refresh(); result.textContent = ''; setResultVisible(result, false); setMsg(msg, true, 'Data tabel students dikembalikan ke kondisi awal.'); });
    refresh();
    run();
  }

  /* =========================================================
     7. HOME: MINI SQL WIDGET
     ========================================================= */
  function initMiniSql() {
    const box = $('[data-mini-sql]');
    if (!box) return;
    const input = $('textarea', box), msg = $('[data-mini-msg]', box), table = $('[data-mini-result]', box);
    const run = () => showSqlResult(DBSql.run(input.value), msg, table);
    $('[data-mini-run]', box).addEventListener('click', run);
    input.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    run();
  }

  /* =========================================================
     8. TOOL SWITCHER (tabs)
     ========================================================= */
  function initTools() {
    const tabs = [...document.querySelectorAll('[data-tool]')];
    if (!tabs.length) return;
    const ids = tabs.map(t => t.dataset.tool);
    function open(id, scroll) {
      if (!ids.includes(id)) id = ids[0];
      tabs.forEach(t => { const on = t.dataset.tool === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      ids.forEach(i => { $('#panel-' + i).hidden = i !== id; });
      if (scroll) $('#panel-' + id).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    tabs.forEach(t => {
      t.addEventListener('click', () => { open(t.dataset.tool, true); history.replaceState(null, '', '#' + t.dataset.tool); });
      t.addEventListener('keydown', e => {
        const i = tabs.indexOf(t);
        let n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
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
  initMiniSql();
  initTools();
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================
   Lumbung — sql-engine.js
   A tiny SQL engine simulated in JavaScript (NOT a real database).
   Single table: students. Supports SELECT, INSERT, UPDATE, DELETE.
   Loaded by the home page (mini query box) and the playground.
   The parser and executor below are unchanged from the original
   playground.js; explain() and seed() are additions that never
   touch the data.
   ========================================================== */
(function (root) {
  'use strict';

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

  /* =========================================================
     Plain-language reading of a query (read-only helper).
     Splits a statement into its clauses and describes each one.
     It only tokenises; it never runs or changes anything.
     ========================================================= */
  const STARTERS = new Set(['SELECT', 'FROM', 'WHERE', 'ORDER', 'INSERT', 'VALUES', 'UPDATE', 'SET', 'DELETE']);

  function tokenText(t) { return t.type === 'str' ? `'${t.value.replace(/'/g, "''")}'` : String(t.value); }
  function joinTokens(ts) {
    return ts.reduce((out, t, i) => {
      const prev = ts[i - 1];
      const tight = i === 0 || (t.type === 'sym' && (t.value === ',' || t.value === ')' || t.value === ';')) || (prev && prev.type === 'sym' && prev.value === '(');
      return out + (tight ? '' : ' ') + tokenText(t);
    }, '');
  }
  const upper = t => (t && t.type === 'id' ? t.value.toUpperCase() : null);

  function explain(sql) {
    let tokens;
    try { tokens = tokenize(String(sql)); } catch (e) { return []; }
    const parts = [];
    let depth = 0, cur = null;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i], w = upper(t);
      if (t.type === 'sym' && t.value === '(') depth++;
      if (t.type === 'sym' && t.value === ')') depth = Math.max(0, depth - 1);
      if (depth === 0 && w && STARTERS.has(w)) {
        let kw = w;
        if (w === 'ORDER' && upper(tokens[i + 1]) === 'BY') { kw = 'ORDER BY'; i++; }
        else if (w === 'INSERT' && upper(tokens[i + 1]) === 'INTO') { kw = 'INSERT INTO'; i++; }
        else if (w === 'DELETE' && upper(tokens[i + 1]) === 'FROM') { kw = 'DELETE FROM'; i++; }
        cur = { kw, toks: [] };
        parts.push(cur);
        continue;
      }
      if (t.type === 'sym' && t.value === ';') continue;
      if (cur) cur.toks.push(t);
    }
    const table = p => (p.toks[0] ? p.toks[0].value : '…');
    parts.forEach(p => {
      p.code = joinTokens(p.toks);
      switch (p.kw) {
        case 'SELECT':
          p.gloss = p.toks.length === 1 && p.toks[0].value === '*'
            ? 'Ambil semua kolom.'
            : `Ambil kolom ${p.toks.filter(t => t.type === 'id').map(t => t.value).join(', ')}.`;
          break;
        case 'FROM': p.gloss = `Dari tabel ${table(p)}.`; break;
        case 'WHERE': p.gloss = 'Hanya record yang cocok dengan kondisi ini. Record lain dilewati.'; break;
        case 'ORDER BY': {
          const groups = [[]];
          p.toks.forEach(t => { if (t.type === 'sym' && t.value === ',') groups.push([]); else groups[groups.length - 1].push(t); });
          p.gloss = 'Urutkan hasil ' + groups.filter(g => g.length).map(g => {
            const desc = g.some(t => upper(t) === 'DESC');
            return `berdasarkan ${g[0].value} dari ${desc ? 'besar ke kecil (DESC)' : 'kecil ke besar (ASC)'}`;
          }).join(', lalu ') + '.';
          break;
        }
        case 'INSERT INTO': p.gloss = `Tambah record baru ke tabel ${table(p)}.`; break;
        case 'VALUES': p.gloss = 'Isi record baru dengan nilai-nilai ini, sesuai urutan kolom.'; break;
        case 'UPDATE': p.gloss = `Ubah record di tabel ${table(p)}.`; break;
        case 'SET': p.gloss = 'Ganti nilai kolom dengan nilai baru.'; break;
        case 'DELETE FROM': p.gloss = `Hapus record dari tabel ${table(p)}.`; break;
        default: p.gloss = '';
      }
      delete p.toks;
    });
    const has = k => parts.some(p => p.kw === k);
    if (has('UPDATE') && !has('WHERE')) parts.push({ kw: 'WHERE', code: '(tidak ada)', gloss: 'Tanpa WHERE, semua record di tabel ikut berubah.', warn: true });
    if (has('DELETE FROM') && !has('WHERE')) parts.push({ kw: 'WHERE', code: '(tidak ada)', gloss: 'Tanpa WHERE, semua record di tabel ikut terhapus.', warn: true });
    return parts;
  }

  const api = {
    run(sql) {
      try { return execute(parse(String(sql))); }
      catch (e) { if (e instanceof SqlError) return { ok: false, message: e.message }; throw e; }
    },
    rows() { return data.map(r => ({ ...r })); },
    columns() { return COLUMNS.map(c => c.name); },
    seed() { return SEED.map(r => ({ ...r })); },
    reset() { data = SEED.map(r => ({ ...r })); },
    explain
  };
  root.DBSql = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

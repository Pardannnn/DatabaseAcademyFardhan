/* Differential test: the original SQL engine (fixtures/original/playground.js)
   vs. the new js/sql-engine.js. Every statement is run on both engines in the
   same order; results and table state must match exactly.
   Run: node tests/engine.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

function load(file) {
  const ctx = vm.createContext({ console });
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  return ctx.DBSql;
}
const ROOT = path.join(__dirname, '..');
const makeOld = () => load(path.join(__dirname, 'fixtures', 'original', 'playground.js'));
const makeNew = () => load(path.join(ROOT, 'js', 'sql-engine.js'));

// ---- deterministic RNG so failures are reproducible
let seed = 20261213;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];

const fixed = [
  'SELECT * FROM students;', 'SELECT name, class FROM students;', "SELECT * FROM students WHERE class = 'X RPL';",
  'SELECT * FROM students ORDER BY age DESC;', "INSERT INTO students (name, class, age) VALUES ('Fajar', 'X MM', 16);",
  "UPDATE students SET class = 'XI RPL' WHERE id = 2;", 'DELETE FROM students WHERE id = 3;', 'DELETE FROM students;',
  'UPDATE students SET age = 17;', 'select * from STUDENTS where AGE >= 16 and (class = \'x rpl\' or name like \'a%\')',
  'SELECT id, name, class FROM students WHERE id <= 2;', '', '   ', 'SELEC * FROM students', 'SELECT FROM students',
  'SELECT * students', 'SELECT * FROM teachers', 'SELECT foo FROM students', "SELECT * FROM students WHERE name = 'Andi", 
  'SELECT * FROM students WHERE age = "16"', 'SELECT * FROM students WHERE name = ‘Andi’', 'SELECT * FROM students; SELECT 1',
  "INSERT INTO students VALUES (1, 'Dup', 'X MM', 16)", "INSERT INTO students VALUES (NULL, 'Auto', 'X MM', 16)",
  "INSERT INTO students (name) VALUES ('Solo')", "INSERT INTO students (name, name) VALUES ('A', 'B')",
  "INSERT INTO students (name, age) VALUES ('A', 1.5)", "INSERT INTO students (name, class, age) VALUES ('A','B',1),('C','D',2)",
  "UPDATE students SET id = 1 WHERE id = 2", 'UPDATE students SET id = 99 WHERE id = 2', "UPDATE students SET name = NULL WHERE id = 1",
  'SELECT * FROM students WHERE age IS NULL', 'SELECT * FROM students WHERE age IS NOT NULL ORDER BY name ASC, age DESC',
  'SELECT * FROM students ORDER BY', 'SELECT * FROM students WHERE', 'SELECT * FROM students WHERE (age = 16', 'DROP TABLE students',
  'SELECT * FROM students WHERE age = NULL', 'SELECT * FROM students ORDER age', 'SELECT * FROM students ORDER BY age WHERE age = 1',
  "SELECT * FROM students WHERE name LIKE '_ndi'", 'SELECT * FROM students WHERE age LIKE 1', 'SELECT * FROM students WHERE age <> 16',
  'DELETE students', 'DELETE FROM students WHERE age > 100', 'UPDATE students SET age = 20 WHERE age > 100', 'SELECT * FROM students -- komentar',
  'SELECT * FROM students WHERE age = -1', 'SELECT * FROM students WHERE age = 1.2.3', 'SELECT * FROM students WHERE age = 16 @'
];

const cols = ['id', 'name', 'class', 'age', 'foo'], ops = ['=', '!=', '<>', '<', '>', '<=', '>='];
const strs = ["'Andi'", "'x rpl'", "'X MM'", "'Zed'", "'A%'", "'%i'", "'O''Neil'"], nums = ['1', '2', '3', '15', '16', '17', '99', '0'];
function cond(d = 0) {
  const r = rnd();
  if (d < 2 && r < 0.25) return `${cond(d + 1)} ${pick(['AND', 'OR'])} ${cond(d + 1)}`;
  if (d < 2 && r < 0.32) return `(${cond(d + 1)})`;
  if (r < 0.45) return `${pick(cols)} ${pick(['IS NULL', 'IS NOT NULL'])}`;
  if (r < 0.6) return `${pick(cols)} LIKE ${pick(strs)}`;
  return `${pick(cols)} ${pick(ops)} ${pick([...strs, ...nums])}`;
}
function gen() {
  const r = rnd();
  const where = rnd() < 0.6 ? ' WHERE ' + cond() : '';
  let s;
  if (r < 0.4) s = `SELECT ${rnd() < 0.3 ? '*' : [pick(cols), pick(cols)].join(', ')} FROM students${where}${rnd() < 0.4 ? ' ORDER BY ' + pick(cols) + pick(['', ' ASC', ' DESC']) : ''}`;
  else if (r < 0.6) s = `INSERT INTO students (${[pick(cols), pick(cols)].join(', ')}) VALUES (${pick([...strs, ...nums])}, ${pick([...strs, ...nums])})`;
  else if (r < 0.8) s = `UPDATE students SET ${pick(cols)} = ${pick([...strs, ...nums, 'NULL'])}${where}`;
  else s = `DELETE FROM students${where}`;
  // corrupt some statements: drop, swap or duplicate a random word
  if (rnd() < 0.25) { const w = s.split(' '); const i = Math.floor(rnd() * w.length); const m = rnd(); if (m < 0.4) w.splice(i, 1); else if (m < 0.7) w.splice(i, 0, pick(['FROM', 'WHERE', ',', ')', ';'])); else w[i] = w[(i + 1) % w.length]; s = w.join(' '); }
  return rnd() < 0.5 ? s + ';' : s;
}

let compared = 0, okCount = 0, errCount = 0;
function replay(label, statements, resetEvery) {
  const a = makeOld(), b = makeNew();
  statements.forEach((sql, i) => {
    if (resetEvery && i % resetEvery === 0) { a.reset(); b.reset(); }
    const ra = JSON.stringify(a.run(sql)), rb = JSON.stringify(b.run(sql));
    assert.strictEqual(rb, ra, `[${label} #${i}] result differs for: ${sql}\n old: ${ra}\n new: ${rb}`);
    assert.strictEqual(JSON.stringify(b.rows()), JSON.stringify(a.rows()), `[${label} #${i}] table state differs after: ${sql}`);
    compared++; JSON.parse(ra).ok ? okCount++ : errCount++;
  });
  assert.strictEqual(JSON.stringify(b.columns()), JSON.stringify(a.columns()));
}

replay('fixed-sequence', fixed, 0);
fixed.forEach((s, i) => replay('fixed-isolated-' + i, [s], 0));   // each statement also on a pristine table
const fuzz = Array.from({ length: 6000 }, gen);
replay('fuzz', fuzz, 25);                                           // table reset every 25 statements

// seed() must equal the original starting data
assert.strictEqual(JSON.stringify(makeNew().seed()), JSON.stringify(makeOld().rows()));

// ---- explain(): sanity checks (new, read-only helper)
const E = makeNew().explain;
const kws = q => E(q).map(p => p.kw).join('|');
assert.strictEqual(kws("SELECT name, class FROM students WHERE class = 'X RPL' ORDER BY age DESC;"), 'SELECT|FROM|WHERE|ORDER BY');
assert.strictEqual(kws("INSERT INTO students (name, class, age) VALUES ('Fajar', 'X MM', 16);"), 'INSERT INTO|VALUES');
assert.strictEqual(kws("UPDATE students SET class = 'XI RPL' WHERE id = 2;"), 'UPDATE|SET|WHERE');
assert.strictEqual(kws('DELETE FROM students WHERE id = 3;'), 'DELETE FROM|WHERE');
assert.strictEqual(kws('DELETE FROM students;'), 'DELETE FROM|WHERE');                 // warning part appended
assert.ok(E('DELETE FROM students;').pop().warn, 'missing-WHERE warning flagged');
assert.ok(E('UPDATE students SET age = 1;').pop().warn, 'UPDATE without WHERE flagged');
assert.strictEqual(E("SELECT * FROM students WHERE name = 'Andi").length, 0, 'invalid text returns []');
assert.strictEqual(E('SELECT * FROM students;')[0].gloss, 'Ambil semua kolom.');
assert.strictEqual(E("INSERT INTO students (name) VALUES ('O''Neil');")[1].code, "('O''Neil')");
assert.strictEqual(E('SELECT * FROM students WHERE (age = 15 OR age = 16) AND id > 1;')[2].code, '(age = 15 OR age = 16) AND id > 1');
for (const q of fuzz.slice(0, 500)) E(q);                                           // must never throw

console.log(`engine.test.js: PASS  (${compared} statements compared, ${okCount} ok / ${errCount} error results identical; explain() checks passed)`);

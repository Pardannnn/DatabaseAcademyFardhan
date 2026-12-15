/* Content-preservation test.
   1) Lesson modules: js/module-content.js must equal the ORIGINAL materials.js CONTENT
      after applying only the documented, intentional edits (listed in EDITS).
   2) Quiz: the 12 questions, options and answer indices must equal the original
      (after the two documented copy fixes), once js/quiz.js is present.
   Run: node tests/content.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures', 'original');
const read = f => fs.readFileSync(f, 'utf8');
const evalLiteral = src => vm.runInNewContext('(' + src + ')');
const norm = v => JSON.parse(JSON.stringify(v));   // detach from the vm realm

// ---- 1) modules
const origSrc = read(path.join(FIX, 'materials.js'));
const m = /const CONTENT = (\{[\s\S]*?\n  \});\n\n  \/\* -+ Helpers/.exec(origSrc);
assert.ok(m, 'original CONTENT block found');
const orig = norm(evalLiteral(m[1]));
const next = norm(require(path.join(ROOT, 'js', 'module-content.js')));

const EDITS = [
  ['<h3>', '<h2>'], ['</h3>', '</h2>'],
  ['<strong>DBMS (DBMS: Pengelola Database)</strong>', '<strong>DBMS (Database Management System)</strong>'],
  ['<strong>Diagram ERD (ERD)</strong>', '<strong>ERD (Entity Relationship Diagram)</strong>'],
  ['Try in SQL Query Simulator →', 'Coba di SQL Query Simulator']
];
const applyEdits = v => typeof v === 'string' ? EDITS.reduce((s, [a, b]) => s.split(a).join(b), v)
  : Array.isArray(v) ? v.map(applyEdits) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, applyEdits(x)])) : v;

assert.deepStrictEqual(Object.keys(next), Object.keys(orig), 'same module ids');
assert.strictEqual(Object.keys(next).length, 8, 'eight modules');
assert.deepStrictEqual(next, applyEdits(orig), 'module content equals original + documented edits only');
// the answer indices of the in-module practice questions are untouched
Object.keys(orig).forEach(id => assert.strictEqual(next[id].quiz.answer, orig[id].quiz.answer));
const words = s => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const total = o => Object.values(o).reduce((n, c) => n + words([c.lead, ...c.objectives, c.body, c.example, c.visual.html, c.visual.caption].join(' ')), 0);
console.log(`content.test.js: modules PASS (8 modules; ${total(orig)} words original, ${total(next)} words now; only documented edits differ)`);

// ---- 2) quiz (runs once js/quiz.js exists)
const quizPath = path.join(ROOT, 'js', 'quiz.js');
if (fs.existsSync(quizPath)) {
  const grab = src => { const q = /const QUESTIONS = (\[[\s\S]*?\n  \]);/.exec(src); assert.ok(q, 'QUESTIONS block found'); return norm(evalLiteral(q[1])); };
  const qa = grab(read(path.join(FIX, 'quiz.js'))), qb = grab(read(quizPath));
  const QEDITS = [
    ['DBMS (DBMS: Pengelola Database) mengelola', 'DBMS (Database Management System) mengelola'],
    ['Apa kegunaan Diagram ERD (ERD)?', 'Apa kegunaan ERD (Entity Relationship Diagram)?']
  ];
  const qEdit = v => typeof v === 'string' ? QEDITS.reduce((s, [a, b]) => s.split(a).join(b), v) : Array.isArray(v) ? v.map(qEdit) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, qEdit(x)])) : v;
  assert.strictEqual(qb.length, 12, 'twelve questions');
  assert.deepStrictEqual(qb, qEdit(qa), 'quiz questions equal original + documented copy fixes');
  assert.deepStrictEqual(qb.map(q => q.answer), qa.map(q => q.answer), 'answer indices unchanged');
  console.log('content.test.js: quiz PASS (12 questions, all answer indices identical to the original)');
} else console.log('content.test.js: quiz check skipped (js/quiz.js not rewritten yet)');

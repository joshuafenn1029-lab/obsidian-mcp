#!/usr/bin/env node
// Proves that ChessQuest lessons are correct.
//   node scripts/validate-lessons.mjs src/data/lessons/lesson-007.json
//   node scripts/validate-lessons.mjs --range 26-50
//   node scripts/validate-lessons.mjs --all            (add --json for machine-readable output)
import fs from 'node:fs';
import path from 'node:path';
import { briefFor } from './lib/briefs.mjs';
import { checkAcross, checkLesson } from './lib/check-lesson.mjs';
import { LESSON_DIR, ROOT, lessonId } from './lib/rules.mjs';
import { typeErrors } from './lib/type-check.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const at = args.indexOf('--range');
let files = args.filter((a, i) => !a.startsWith('--') && i !== at + 1 || (at < 0 && !a.startsWith('--'))).map((f) => path.resolve(f));
if (args.includes('--all')) files = Array.from({ length: 100 }, (_, i) => path.join(LESSON_DIR, `${lessonId(i + 1)}.json`));
if (at >= 0) {
  const [from, to = from] = (args[at + 1] ?? '').split('-').map(Number);
  if (!from || !to) { console.error('Use --range like 26-50'); process.exit(2); }
  files = Array.from({ length: to - from + 1 }, (_, i) => path.join(LESSON_DIR, `${lessonId(from + i)}.json`));
}
if (!files.length) { console.error('Usage: node scripts/validate-lessons.mjs <lesson.json ...> | --range 26-50 | --all'); process.exit(2); }

const reports = files.map((file) => ({ file, name: path.relative(ROOT, file), errors: [], warnings: [] }));
const parsed = [];
for (const r of reports) {
  if (!fs.existsSync(r.file)) { r.errors.push({ where: 'file', message: 'missing' }); continue; }
  const text = fs.readFileSync(r.file, 'utf8');
  try { parsed.push({ report: r, file: r.file, text, lesson: JSON.parse(text) }); } catch (e) { r.errors.push({ where: 'file', message: `not valid JSON: ${e.message}` }); }
}
const types = parsed.length ? typeErrors(parsed) : new Map();
for (const p of parsed) {
  const problems = types.get(p.file);
  if (problems.length) { p.report.errors.push(...problems.map((message) => ({ where: 'schema', message }))); continue; }
  const expected = path.basename(p.file, '.json');
  if (/^lesson-\d{3}$/.test(expected) && p.lesson.id !== expected) p.report.errors.push({ where: 'id', message: `the file is ${expected} but the id is ${p.lesson.id}` });
  try {
    const { errors, warnings } = checkLesson(p.lesson, briefFor(p.lesson.number));
    p.report.errors.push(...errors);
    p.report.warnings.push(...warnings);
  } catch (e) { p.report.errors.push({ where: 'validator', message: `crashed: ${e.stack}` }); }
}
const across = parsed.length > 1 ? checkAcross(parsed.filter((p) => !types.get(p.file).length).map((p) => p.lesson)) : [];
const failed = reports.filter((r) => r.errors.length);

if (json) console.log(JSON.stringify({ reports, across }, null, 2));
else {
  const print = (kind, f) => console.log(`  ${kind} ${f.where}: ${f.message}${f.fen ? `\n        ${f.fen}` : ''}`);
  for (const r of reports) {
    const warned = r.warnings.length ? `, ${r.warnings.length} warning(s)` : '';
    if (r.errors.length) console.log(`FAIL ${r.name} (${r.errors.length} error(s)${warned})`);
    else if (files.length <= 5 || r.warnings.length) console.log(`PASS ${r.name}${warned && ` (${r.warnings.length} warning(s))`}`);
    r.errors.forEach((f) => print('error  ', f));
    r.warnings.forEach((f) => print('warning', f));
  }
  if (across.length) { console.log('\nRepeated between lessons:'); across.forEach((a) => console.log(`  ${a}`)); }
  if (files.length > 1) console.log(`\n${reports.length} checked, ${reports.length - failed.length} passed, ${failed.length} failed, ${reports.reduce((n, r) => n + r.warnings.length, 0)} warning(s)`);
}
process.exit(failed.length ? 1 : 0);

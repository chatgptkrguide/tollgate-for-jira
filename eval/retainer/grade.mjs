// Grade the retainer run against the independent answer key.  Usage: node eval/retainer/grade.mjs eval/retainer/results-YYYY-MM-DD-runN.tsv
// The answer key was written by a separate reviewer who saw only the plan and the requests.
import { readFileSync } from 'node:fs';

const key = JSON.parse(readFileSync(new URL('./answer-key-independent.json', import.meta.url), 'utf8'));
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));
const got = new Map(rows.map(([id, , verdict, clause]) => [id, { verdict, clause }]));
let strict = 0; let lenient = 0; let clause = 0; let clauseOf = 0; const misses = [];
for (const k of key) {
  const g = got.get(k.id);
  const ok = g.verdict === k.expected;
  strict += ok; lenient += ok || k.alsoAcceptable.includes(g.verdict);
  if (ok && k.clause) { clauseOf += 1; clause += g.clause === k.clause; }
  if (!ok) misses.push(`${k.id}: expected ${k.expected}, got ${g.verdict} ${g.clause}`);
}
console.log(`verdict (strict): ${strict}/${key.length}`);
console.log(`verdict (counting accepted alternatives): ${lenient}/${key.length}`);
console.log(`same deciding clause when the verdict is right: ${clause}/${clauseOf}`);
if (misses.length) console.log(misses.join('\n'));

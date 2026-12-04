// Grade a results file against eval/requests.json.  Usage: node eval/grade.mjs eval/results-YYYY-MM-DD.tsv
// E01..E30 were created as BRL-9..BRL-38 on the demo site (key number = E number + 8).
import { readFileSync } from 'node:fs';

const reqs = JSON.parse(readFileSync(new URL('./requests.json', import.meta.url), 'utf8'));
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));
const got = new Map(rows.map(([key, verdict, clause]) => [Number(key.split('-')[1]) - 8, { verdict, clause }]));
const tally = { strict: 0, lenient: 0, clause: 0, clauseOf: 0 };
const confusion = {};
const lines = [];
for (const r of reqs) {
  const g = got.get(Number(r.id.slice(1)));
  const strict = g.verdict === r.expected;
  const lenient = strict || r.alsoAcceptable.includes(g.verdict);
  tally.strict += strict; tally.lenient += lenient;
  if (strict && r.clause) { tally.clauseOf += 1; tally.clause += g.clause === r.clause; }
  confusion[`${r.expected} -> ${g.verdict}`] = (confusion[`${r.expected} -> ${g.verdict}`] ?? 0) + 1;
  if (!strict) lines.push(`${r.id} ${r.summary}: expected ${r.expected}${r.alsoAcceptable.length ? ` (or ${r.alsoAcceptable})` : ''}, got ${g.verdict} ${g.clause}`);
}
console.log(`verdict (strict): ${tally.strict}/${reqs.length}`);
console.log(`verdict (counting accepted alternatives): ${tally.lenient}/${reqs.length}`);
console.log(`same deciding clause when the verdict is right: ${tally.clause}/${tally.clauseOf}`);
console.log(confusion);
console.log(lines.join('\n'));

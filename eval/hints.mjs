// Offline check of the no-AI clause hints: is the deciding clause among the hints
// (top 3 by shared rare words, plus one clause from the exclusions section)?
// Usage: node eval/hints.mjs
import { readFileSync } from 'node:fs';
import { splitClauses } from '../src/domain/sow.js';
import { rankClauses } from '../src/domain/match.js';

const clauses = splitClauses(readFileSync(new URL('../demo/sow-brightline.html', import.meta.url), 'utf8'));
const reqs = JSON.parse(readFileSync(new URL('./requests.json', import.meta.url), 'utf8'));
let hit = 0, total = 0;
for (const r of reqs.filter((x) => x.clause)) {
  const ids = rankClauses(`${r.summary}\n${r.description}`, clauses, 3).map((c) => c.id);
  total += 1;
  if (ids.includes(r.clause)) hit += 1;
  else console.log(`miss ${r.id} want ${r.clause} got ${ids.join(',') || '-'}`);
}
console.log(`deciding clause among the hints: ${hit}/${total}`);

// Cheap, deterministic pre-check: which SOW clauses look related to a request.
// Runs on every new work item without calling a model, so it costs no AI credits.
// It never decides scope; it only points the reader (and the agent) at the right clauses.
import { normalize } from './text.js';

const STOP = new Set(`the a an and or but for nor so yet to of in on at by with from as is are was were be been being
this that these those it its we our you your they their them he she his her i me my can could would should will
shall may might must do does did done have has had not no yes please also just more less some any all each every
there here what which who whom when where why how into onto than then too very about over under again new add
make made like want wants need needs get got let us one two three four five page pages work item items`.split(/\s+/));

/** Words worth matching on, lightly stemmed so "classes" meets "class" and "logged" meets "log". */
export function keywords(text) {
  return normalize(text)
    .replace(/\b(?:sign|log)[\s-]?(?:in|on)\b/g, 'login') // "sign in", "log-in", "signon" -> login
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => w.replace(/(?:ies)$/, 'y').replace(/(?:ing|ed|es|s)$/, '') || w)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/**
 * Rank clauses by shared rare words with the request (inverse clause frequency).
 * @returns {{id: string, heading: string, text: string, score: number, words: string[]}[]}
 */
export function rankClauses(requestText, clauses, limit = 3) {
  // Title text before the first numbered section ("0.n") names the project, not the scope.
  const docs = clauses.filter((c) => !c.id.startsWith('0.')).map((c) => ({ clause: c, words: new Set(keywords(`${c.text} ${c.heading}`)) }));
  const df = new Map();
  for (const d of docs) for (const w of d.words) df.set(w, (df.get(w) ?? 0) + 1);
  const n = docs.length || 1;
  const query = new Set(keywords(requestText));
  return docs
    .map(({ clause, words }) => {
      const shared = [...query].filter((w) => words.has(w));
      const score = shared.reduce((sum, w) => sum + Math.log(1 + n / df.get(w)), 0);
      return { id: clause.id, heading: clause.heading, text: clause.text, score: Math.round(score * 100) / 100, words: shared };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id, 'en', { numeric: true }))
    .slice(0, limit);
}

// Cheap, deterministic pre-check: which SOW clauses look related to a request.
// Runs on every new work item without calling a model, so it costs no AI credits.
// It never decides scope; it only points the reader (and the agent) at the right clauses.
import { normalize } from './text.js';

const STOP = new Set(`the a an and or but for nor so yet to of in on at by with from as is are was were be been being
this that these those it its we our you your they their them he she his her i me my can could would should will
shall may might must do does did done have has had not no yes please also just more less some any all each every
there here what which who whom when where why how into onto than then too very about over under again
make made like want wants need needs get got let us one two three four five work item items`.split(/\s+/));

// A few words that mean the same thing in agency SOWs and client requests.
const SAME = [
  [/\b(?:iphone|ipad|android|mobile|tablet|tablets|phone|phones|desktop|safari|chrome|firefox|edge|browser|browsers)\b/g, 'device'],
  [/\b(?:login|password|account|accounts|member|members|membership)\b/g, 'account'],
  [/\b(?:subscription|subscriptions|monthly|pass)\b/g, 'subscription'],
  [/\b(?:seo|ranking|google search|search engine|search)\b/g, 'search'],
  [/\b(?:ads|ad|advert|adverts|advertising|instagram|facebook|campaign|marketing)\b/g, 'marketing'],
  [/\b(?:copywriting|write|writing|wording)\b/g, 'copywriting'],
  [/\b(?:replace|replacing|swap|swapping)\b/g, 'replace'],
];

/** Light English stemming: pages/page, classes/class, logged/log, studies/study. */
function stem(w) {
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (/(?:ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) return w.slice(0, -1);
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  return w;
}

/** Words worth matching on, lightly stemmed so "classes" meets "class" and "logged" meets "log". */
export function keywords(text) {
  return normalize(text)
    .replace(/\b(?:sign|log)[\s-]?(?:in|on)\b/g, 'login') // "sign in", "log-in", "signon" -> login
    .replace(/[\s\S]*/, (t) => SAME.reduce((acc, [re, to]) => acc.replace(re, to), t))
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/**
 * Rank clauses by shared rare words with the request (inverse clause frequency).
 * @returns {{id: string, heading: string, text: string, score: number, words: string[]}[]}
 */
const EXCLUSION_HEADING = /\b(?:not included|out of scope|exclusions?|excluded)\b/i;

export function rankClauses(requestText, clauses, limit = 3) {
  // Title text before the first numbered section ("0.n") names the project, not the scope.
  const docs = clauses.filter((c) => !c.id.startsWith('0.')).map((c) => ({ clause: c, words: new Set(keywords(`${c.text} ${c.heading}`)) }));
  const df = new Map();
  for (const d of docs) for (const w of d.words) df.set(w, (df.get(w) ?? 0) + 1);
  const n = docs.length || 1;
  const query = new Set(keywords(requestText));
  const ranked = docs
    .map(({ clause, words }) => {
      const shared = [...query].filter((w) => words.has(w));
      const score = shared.reduce((sum, w) => sum + Math.log(1 + n / df.get(w)), 0);
      return { id: clause.id, heading: clause.heading, text: clause.text, score: Math.round(score * 100) / 100, words: shared };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id, 'en', { numeric: true }));
  const top = ranked.slice(0, limit);
  // Exclusions decide many requests but share few words with them: keep the best one in view.
  // When nothing in the exclusions shares a word, the first exclusion still frames the question.
  const exclusion = ranked.find((r) => EXCLUSION_HEADING.test(r.heading))
    ?? docs.map((d) => d.clause).filter((c) => EXCLUSION_HEADING.test(c.heading)).map((c) => ({ id: c.id, heading: c.heading, text: c.text, score: 0, words: [] }))[0];
  if (exclusion && !top.some((t) => t.id === exclusion.id)) top.push({ ...exclusion, exclusion: true });
  return top;
}

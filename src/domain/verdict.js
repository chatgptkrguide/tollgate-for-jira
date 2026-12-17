// The grounding guard and the money math. Nothing here calls a model:
// the model proposes, this code decides whether the proposal may be stored.
import { normalize, normalizeQuote } from './text.js';
import { isExclusion } from './sow.js';

export const VERDICTS = ['IN_SCOPE', 'OUT_OF_SCOPE', 'UNCLEAR'];
const MIN_QUOTE_CHARS = 8;
// A SOW quote must carry meaning on its own: "Not included" or "5 pages" does not decide anything.
const MIN_SOW_QUOTE_WORDS = 4;
const words = (t) => normalizeQuote(t).split(/\s+/).filter(Boolean).length;
// One change request above this is too big to price from a single sentence; the agent answers UNCLEAR instead.
const MAX_HOURS = 80;

/** Find the clause that contains the quote verbatim (after normalization). */
export function findClause(quote, clauses) {
  const q = normalizeQuote(quote);
  if (q.length < MIN_QUOTE_CHARS) return null;
  return clauses.find((c) => normalize(c.text).includes(q)) ?? null;
}

/** True when the quote appears verbatim in the request text. */
export function inRequest(quote, requestText) {
  const q = normalizeQuote(quote);
  return q.length >= MIN_QUOTE_CHARS && normalize(requestText).includes(q);
}

/**
 * Validate a verdict proposed by the agent.
 * @returns {{ok: true, value: object} | {ok: false, errors: string[]}}
 */
/** A guard error in plain words for the panel: field names out, the fix hint in brackets dropped. */
export function guardReason(error) {
  return String(error)
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/^requestQuote/, 'the request quote')
    .replace(/^sowQuote/, 'the SOW quote')
    .replace(/verbatim (sentence|phrase)/, 'word-for-word $1');
}

export function validateVerdict(input, { clauses, requestText }) {
  const errors = [];
  const verdict = String(input.verdict ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (!VERDICTS.includes(verdict)) errors.push(`verdict must be one of ${VERDICTS.join(', ')}`);

  if (!input.requestQuote || !inRequest(input.requestQuote, requestText)) {
    errors.push('requestQuote is not a verbatim phrase from the work item (copy at least a few words exactly)');
  }

  let clause = null;
  if (input.sowQuote) {
    clause = findClause(input.sowQuote, clauses);
    if (!clause) errors.push('sowQuote is not a verbatim sentence from the SOW (copy it exactly from get-sow)');
    else if (words(input.sowQuote) < MIN_SOW_QUOTE_WORDS) errors.push(`sowQuote must be at least ${MIN_SOW_QUOTE_WORDS} words of the clause, enough to show what it covers`);
    // Meaning check: a sentence from the exclusions can only show that work is NOT covered.
    // The opening lines name the parties and dates; they do not say what the work covers.
    else if (clause.preamble && verdict !== 'UNCLEAR') {
      errors.push('sowQuote is from the opening lines of the SOW (title, parties, dates), which do not define the work. Quote the numbered clause that covers or excludes it, or use UNCLEAR');
    }
    else if (verdict === 'IN_SCOPE' && isExclusion(clause)) {
      errors.push(`sowQuote is from "${clause.heading}", which lists what the SOW excludes, so it cannot show the request is in scope. Quote the clause that covers it, or use OUT_OF_SCOPE or UNCLEAR`);
    }
  } else if (verdict === 'IN_SCOPE' || verdict === 'OUT_OF_SCOPE') {
    errors.push(`${verdict} needs a sowQuote: the SOW sentence that covers or excludes this request`);
  }

  let hours = null;
  if (verdict === 'OUT_OF_SCOPE') {
    hours = Number(input.estimatedHours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > MAX_HOURS) {
      errors.push(`OUT_OF_SCOPE needs estimatedHours between 0 and ${MAX_HOURS}`);
    }
  }

  const question = String(input.clientQuestion ?? '').trim();
  if (verdict === 'UNCLEAR' && !question) errors.push('UNCLEAR needs clientQuestion: what to ask the client');

  const reasoning = String(input.reasoning ?? '').trim();
  if (!reasoning) errors.push('reasoning is required');

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      verdict,
      sowClauseId: clause?.id ?? null,
      sowQuote: clause ? String(input.sowQuote).trim() : null,
      requestQuote: String(input.requestQuote).trim(),
      reasoning: reasoning.slice(0, 1500),
      clientQuestion: question ? question.slice(0, 500) : null,
      estimatedHours: verdict === 'OUT_OF_SCOPE' ? hours : null,
    },
  };
}

/**
 * Price a change: hours are rounded up to the billing increment, then multiplied by the rate.
 * Integer cents avoid floating point drift.
 */
export function priceChange(hours, { hourlyRate, incrementHours = 0.5 }) {
  const rate = Number(hourlyRate);
  const step = Number(incrementHours) > 0 ? Number(incrementHours) : 0.5;
  if (!Number.isFinite(rate) || rate < 0) throw new Error('hourlyRate must be a non-negative number');
  const billedHours = Math.ceil(Number(hours) / step - 1e-9) * step;
  const cents = Math.round(billedHours * rate * 100);
  return { billedHours, amount: cents / 100 };
}

export function formatMoney(amount, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

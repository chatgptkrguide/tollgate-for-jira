import { describe, it, expect } from 'vitest';
import { adfToText } from '../src/domain/adf.js';
import { splitClauses, decodeEntities } from '../src/domain/sow.js';
import { normalize, normalizeQuote } from '../src/domain/text.js';
import { findClause, inRequest, validateVerdict, priceChange, formatMoney } from '../src/domain/verdict.js';
import { parseBillingFields } from '../src/domain/settings.js';

const SOW = `
<h2>1. Website</h2>
<p>1.1 We build five pages: Home, About, Classes, Teachers and Contact.</p>
<h2>2. Support</h2>
<p>2.1 For 30 days after launch, fixes to the design and features in this SOW are free of charge.</p>
<h2>3. Classes</h2>
<ul><li><p>3.1 Winter class pages for the four classes listed in Appendix A, each with a timetable and a sign&#8209;up button.</p></li></ul>
<h2>6. Not included</h2>
<table><tbody><tr><td>New pages not listed above, new features, member accounts or social login.</td></tr></tbody></table>
<p>Rate: $60 per hour, billed in half&nbsp;hour steps.</p>
`;

describe('splitClauses', () => {
  const clauses = splitClauses(SOW);
  it('keeps author numbering and assigns ids to unnumbered blocks', () => {
    expect(clauses.map((c) => c.id)).toEqual(['1.1', '2.1', '3.1', '6.1', '6.2']);
    expect(clauses[2].heading).toBe('3. Classes');
  });
  it('does not read a list item twice when it wraps a paragraph', () => {
    expect(clauses.filter((c) => c.text.includes('Winter class pages'))).toHaveLength(1);
  });
  it('decodes entities', () => {
    expect(clauses[4].text).toContain('half hour');
    expect(decodeEntities('a&amp;b &#x41; &rsquo;')).toBe('a&b A ’');
  });
  it('ignores macro parameters and duplicate ids get a mark', () => {
    const c = splitClauses('<ac:parameter ac:name="x">junk</ac:parameter><p>1. One</p><p>1. Again</p>');
    expect(c.map((x) => x.id)).toEqual(['1', "1'"]);
  });
  it('returns [] for empty input', () => expect(splitClauses('')).toEqual([]));
  it('labels title text 0.n and appendix items by letter', () => {
    const c = splitClauses('<h1>SOW</h1><p>Client: X</p><h2>1. Web</h2><p>1.1 Five pages.</p><h2>Appendix A: Classes</h2><ul><li><p>A.1 Math</p></li><li><p>Physics</p></li></ul>');
    expect(c.map((x) => x.id)).toEqual(['0.1', '1.1', 'A.1', 'A.2']);
  });
});

describe('normalize', () => {
  it('forgives typography only', () => {
    expect(normalize('“Sign‑up” button')).toBe('"sign-up" button');
    expect(normalizeQuote('"...the four classes listed."')).toBe('the four classes listed');
  });
});

describe('adfToText', () => {
  it('flattens paragraphs, breaks and mentions', () => {
    const doc = { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Hi ' }, { type: 'mention', attrs: { text: '@Ann' } }, { type: 'hardBreak' }, { type: 'text', text: 'one more class' }] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tue/Thu' }] }] }] },
    ] };
    expect(adfToText(doc)).toBe('Hi @Ann\none more class\nTue/Thu');
  });
  it('handles null and plain strings', () => {
    expect(adfToText(null)).toBe('');
    expect(adfToText('plain')).toBe('plain');
  });
});

describe('quote guard', () => {
  const clauses = splitClauses(SOW);
  const requestText = 'Hi! We are opening one more winter class (Math II). Can you add a page for it?';
  it('finds clauses despite curly quotes and dashes', () => {
    expect(findClause('the four classes listed in Appendix A, each with a timetable and a sign-up button', clauses).id).toBe('3.1');
  });
  it('rejects paraphrases and very short quotes', () => {
    expect(findClause('four winter classes from the appendix', clauses)).toBeNull();
    expect(findClause('class', clauses)).toBeNull();
  });
  it('checks the request side', () => {
    expect(inRequest('one more winter class', requestText)).toBe(true);
    expect(inRequest('a new winter course', requestText)).toBe(false);
  });

  it('accepts a grounded OUT_OF_SCOPE verdict', () => {
    const r = validateVerdict({ verdict: 'out of scope', sowQuote: 'Winter class pages for the four classes listed in Appendix A', requestQuote: 'one more winter class', reasoning: 'Only four classes are covered.', estimatedHours: 3.2 }, { clauses, requestText });
    expect(r.ok).toBe(true);
    expect(r.value).toMatchObject({ verdict: 'OUT_OF_SCOPE', sowClauseId: '3.1', estimatedHours: 3.2 });
  });
  it('rejects an invented SOW quote', () => {
    const r = validateVerdict({ verdict: 'OUT_OF_SCOPE', sowQuote: 'Extra classes cost $240 each.', requestQuote: 'one more winter class', reasoning: 'x', estimatedHours: 4 }, { clauses, requestText });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toMatch(/sowQuote is not a verbatim/);
  });
  it('requires hours for OUT_OF_SCOPE and a client question for UNCLEAR', () => {
    const base = { requestQuote: 'one more winter class', reasoning: 'x' };
    expect(validateVerdict({ ...base, verdict: 'OUT_OF_SCOPE', sowQuote: 'member accounts or social login' }, { clauses, requestText }).errors.join(' ')).toMatch(/estimatedHours/);
    expect(validateVerdict({ ...base, verdict: 'UNCLEAR' }, { clauses, requestText }).errors.join(' ')).toMatch(/clientQuestion/);
    expect(validateVerdict({ ...base, verdict: 'UNCLEAR', clientQuestion: 'Which page?' }, { clauses, requestText }).ok).toBe(true);
  });
  it('rejects unknown verdicts and missing reasoning', () => {
    const r = validateVerdict({ verdict: 'MAYBE', requestQuote: 'one more winter class' }, { clauses, requestText });
    expect(r.errors).toHaveLength(2);
  });
});

describe('preamble guard', () => {
  const doc = splitClauses('<h1>Retainer: Smile Lane</h1>\n<p>Client: Smile Lane Dental, four clinics (fictional).</p>\n<h2>1. Maintenance</h2>\n<p>1.1 We fix defects in the iOS app and the Android app.</p>');
  const requestText = 'Please add our fifth clinic to the app';
  const base = { requestQuote: 'add our fifth clinic', reasoning: 'x', estimatedHours: 4, clientQuestion: 'Which clinic?' };

  it('marks the opening lines as preamble, not numbered clauses', () => {
    expect(doc.find((c) => c.text.startsWith('Client')).preamble).toBe(true);
    expect(doc.find((c) => c.id === '1.1').preamble).toBeUndefined();
  });

  it('refuses a scope decision quoted from the preamble but allows UNCLEAR', () => {
    const quote = 'Smile Lane Dental, four clinics';
    expect(validateVerdict({ ...base, verdict: 'OUT_OF_SCOPE', sowQuote: quote }, { clauses: doc, requestText }).errors.join(' ')).toMatch(/opening lines/);
    expect(validateVerdict({ ...base, verdict: 'UNCLEAR', sowQuote: quote }, { clauses: doc, requestText }).ok).toBe(true);
  });
});

describe('priceChange', () => {
  it('rounds up to the billing step', () => {
    expect(priceChange(3.2, { hourlyRate: 60 })).toEqual({ billedHours: 3.5, amount: 210 });
    expect(priceChange(4, { hourlyRate: 60 })).toEqual({ billedHours: 4, amount: 240 });
    expect(priceChange(1.01, { hourlyRate: 55.5, incrementHours: 1 })).toEqual({ billedHours: 2, amount: 111 });
  });
  it('rejects a bad rate', () => expect(() => priceChange(1, { hourlyRate: -1 })).toThrow());
  it('formats money', () => expect(formatMoney(240, 'USD')).toBe('$240.00'));
});

import { rankClauses, keywords } from '../src/domain/match.js';

describe('rankClauses', () => {
  const clauses = [
    { id: '1.1', heading: '1. Website', text: '1.1 We design and build five pages: Home, About, Classes, Teachers and Contact.' },
    { id: '3.1', heading: '3. Classes', text: '3.1 Winter class pages for the four classes listed in Appendix A, each with a timetable and a sign-up button.' },
    { id: '4.2', heading: '4. Video lessons', text: '4.2 Buyers open their lessons with a one-time code. There are no member accounts and no social login.' },
    { id: '6.1', heading: '6. Not included', text: '6.1 New pages not listed above, new features, member accounts or social login, and subscriptions are not included.' },
  ];
  it('stems plurals and drops stop words', () => {
    expect(keywords('The Winter Classes')).toEqual(['winter', 'class']);
  });
  it('points a winter class request at clause 3.1 first', () => {
    expect(rankClauses('Add a second winter class page for Grade 10 Math II', clauses)[0].id).toBe('3.1');
  });
  it('finds both the feature and the exclusion for social login', () => {
    const ids = rankClauses('Let students log in with Kakao social login', clauses).map((r) => r.id);
    expect(ids.slice(0, 2).sort()).toEqual(['4.2', '6.1']);
  });
  it('treats "sign in" as login', () => {
    expect(rankClauses('Let parents sign in with Google', clauses).map((r) => r.id).sort()).toEqual(['4.2', '6.1']);
  });
  it('keeps one exclusion clause in view even when no words are shared', () => {
    const r = rankClauses('zzz qqq', clauses);
    expect(r.map((x) => [x.id, x.exclusion])).toEqual([['6.1', true]]);
  });
  it('returns nothing for a SOW without matches or exclusions', () => {
    expect(rankClauses('zzz qqq', clauses.filter((c) => c.id !== '6.1'))).toEqual([]);
  });
});

describe('parseBillingFields', () => {
  it('accepts whole and fractional billing steps', () => {
    for (const step of ['1', '0.5', '0.25', '1.5', '8']) {
      expect(parseBillingFields({ hourlyRate: '80', incrementHours: step, currency: 'usd' })).toEqual({ ok: true, hourlyRate: 80, incrementHours: Number(step), currency: 'USD' });
    }
  });
  it('rejects steps and rates that are not plain positive numbers', () => {
    for (const step of ['0', '9', '', 'abc', '1,5', '-1', '1e1']) {
      expect(parseBillingFields({ hourlyRate: '60', incrementHours: step }).ok).toBe(false);
    }
    expect(parseBillingFields({ hourlyRate: 'sixty', incrementHours: '1' }).ok).toBe(false);
    expect(parseBillingFields({ hourlyRate: '60', incrementHours: '1', currency: 'dollars' }).ok).toBe(false);
  });
});

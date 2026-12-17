import { describe, it, expect } from 'vitest';
import { summarize } from '../src/domain/summary.js';

const items = ['P-1', 'P-2', 'P-3', 'P-4', 'P-5'].map((key) => ({ key, summary: key, created: '2026-12-01' }));
const verdicts = new Map([
  ['P-1', { verdict: 'OUT_OF_SCOPE', billedHours: 2, amount: 120, currency: 'USD', changeRequestKey: 'P-9' }],
  ['P-2', { verdict: 'OUT_OF_SCOPE', billedHours: 1.5, amount: 90, currency: 'USD', changeRequestKey: null }],
  ['P-3', { verdict: 'IN_SCOPE' }],
  ['P-4', { verdict: 'UNCLEAR' }],
]);

describe('summarize', () => {
  it('totals out-of-scope work and separates what is not billed yet', () => {
    const s = summarize(items, verdicts);
    expect(s.total).toBe(5);
    expect(s.outOfScope).toEqual({ count: 2, hours: 3.5, amount: 210 });
    expect(s.notBilled).toEqual({ count: 1, hours: 1.5, amount: 90, keys: ['P-2'] });
    expect(s.inScope).toBe(1);
    expect(s.unclear).toEqual(['P-4']);
    expect(s.unchecked).toEqual(['P-5']);
  });

  it('counts checked verdicts and drafts the guard sent back', () => {
    const withGuard = new Map(verdicts);
    withGuard.set('P-3', { verdict: 'IN_SCOPE', guard: { sentBack: 2, reasons: [] } });
    expect(summarize(items, withGuard).guard).toEqual({ checked: 4, sentBack: 2 });
  });

  it('handles a project with no verdicts', () => {
    const s = summarize(items, new Map());
    expect(s.outOfScope.amount).toBe(0);
    expect(s.unchecked).toHaveLength(5);
    expect(s.currency).toBe('USD');
  });
});

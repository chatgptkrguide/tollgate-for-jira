// The tollgate (workflow validator) and the gaps in the agreement: pure rules, no Jira.
import { describe, it, expect } from 'vitest';
import { gateDecision } from '../src/domain/gate.js';
import { findGaps, validateProposal, parseKeys } from '../src/domain/gaps.js';

const money = (a, c) => `${c} ${a.toFixed(2)}`;
const base = { issueKey: 'BRL-39', configured: true, money };

describe('gateDecision', () => {
  it('lets everything through in a space without a scope page', () => {
    expect(gateDecision({ ...base, configured: false, verdict: null }).result).toBe(true);
  });
  it('never holds up a proven Tollgate change request', () => {
    expect(gateDecision({ ...base, isChangeRequest: true, verdict: null }).result).toBe(true);
  });
  it('holds an in-scope item when the agreement changed after the check', () => {
    const v = { verdict: 'IN_SCOPE' };
    expect(gateDecision({ ...base, verdict: v }).result).toBe(true);
    const r = gateDecision({ ...base, verdict: v, sowChanged: { from: 1, to: 2 } });
    expect(r.result).toBe(false);
    expect(r.errorMessage).toContain('version 1 to 2');
  });
  it('lets unchecked items through when the space turned that off', () => {
    expect(gateDecision({ ...base, holdUnchecked: false, verdict: null }).result).toBe(true);
    expect(gateDecision({ ...base, holdUnchecked: false, verdict: { verdict: 'OUT_OF_SCOPE' } }).result).toBe(false);
  });
  it('stops an unchecked request and says how to check it', () => {
    const r = gateDecision({ ...base, verdict: null });
    expect(r.result).toBe(false);
    expect(r.errorMessage).toMatch(/Agents > Tollgate/);
  });
  it('lets in-scope work start', () => {
    expect(gateDecision({ ...base, verdict: { verdict: 'IN_SCOPE' } }).result).toBe(true);
  });
  it('stops extra work without a change request and names the clause and the price', () => {
    const r = gateDecision({ ...base, verdict: { verdict: 'OUT_OF_SCOPE', sowClauseId: '3.1', amount: 120, currency: 'USD', billedHours: 2 } });
    expect(r.result).toBe(false);
    expect(r.errorMessage).toContain('clause 3.1');
    expect(r.errorMessage).toContain('USD 120.00 for 2 h');
  });
  it('opens once the change request exists', () => {
    expect(gateDecision({ ...base, verdict: { verdict: 'OUT_OF_SCOPE', changeRequestKey: 'BRL-50' } }).result).toBe(true);
  });
  it('stops unclear work and repeats the question to ask', () => {
    const r = gateDecision({ ...base, verdict: { verdict: 'UNCLEAR', clientQuestion: 'Which pages?' } });
    expect(r.result).toBe(false);
    expect(r.errorMessage).toContain('"Which pages?"');
  });
});

describe('findGaps', () => {
  const items = ['BRL-6', 'BRL-31', 'BRL-32', 'BRL-36', 'BRL-9'].map((key) => ({ key, summary: `s ${key}` }));
  const verdicts = new Map([
    ['BRL-6', { verdict: 'UNCLEAR', sowClauseId: '2.2', sowClauseHeading: '2. Support', clientQuestion: 'q6' }],
    ['BRL-31', { verdict: 'UNCLEAR', sowClauseId: '2.2', clientQuestion: 'q31' }],
    ['BRL-32', { verdict: 'UNCLEAR', sowClauseId: '2.2' }],
    ['BRL-36', { verdict: 'UNCLEAR', sowClauseId: null }],
    ['BRL-9', { verdict: 'IN_SCOPE', sowClauseId: '2.1' }],
  ]);
  it('groups unclear requests by the clause they ran into, biggest group first', () => {
    const g = findGaps(items, verdicts);
    expect(g.map((x) => [x.clauseId, x.keys.length])).toEqual([['2.2', 3], [null, 1]]);
    expect(g[0].heading).toBe('Support');
    expect(g[0].requests[0].question).toBe('q6');
  });

  it('parses keys from loose text', () => {
    expect(parseKeys('brl-6, BRL-31;BRL-31  x')).toEqual(['BRL-6', 'BRL-31']);
  });

  it('accepts a clause that cites only unclear requests of the project', () => {
    const r = validateProposal({ issueKeys: 'BRL-6, BRL-31', proposedClause: 'Design changes after sign-off are quoted separately at the hourly rate.' }, { projectKey: 'BRL', verdicts });
    expect(r.ok).toBe(true);
    expect(r.value.issueKeys).toEqual(['BRL-6', 'BRL-31']);
  });
  it('rejects a clause that cites a decided request, another project, or nothing', () => {
    const r = validateProposal({ issueKeys: 'BRL-9, BIL-1', proposedClause: 'short' }, { projectKey: 'BRL', verdicts });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toMatch(/BRL-9 has no UNCLEAR verdict/);
    expect(r.errors.join(' ')).toMatch(/BIL-1 is not in BRL/);
    expect(r.errors.join(' ')).toMatch(/20 to 600/);
    expect(validateProposal({ issueKeys: '', proposedClause: 'x'.repeat(30) }, { projectKey: 'BRL', verdicts }).ok).toBe(false);
  });
});

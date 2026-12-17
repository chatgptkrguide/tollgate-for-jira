// Service-layer tests: the guard, the price, the tamper-proof store, the change request lock and permissions.
// Jira, Confluence and Forge storage are replaced by in-memory fakes.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SAMPLES } from '../src/domain/sample.js';

const kv = new Map();
vi.mock('@forge/kvs', () => ({
  kvs: {
    get: async (k) => (kv.has(k) ? structuredClone(kv.get(k)) : undefined),
    set: async (k, v, opts) => {
      if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && kv.has(k)) throw new Error('Key already exists');
      kv.set(k, structuredClone(v));
    },
    delete: async (k) => { kv.delete(k); },
  },
}));

const props = new Map();
const created = [];
let browse = true;
let failCreate = false;
const ITEM = {
  key: 'BRL-1', id: '10001', projectKey: 'BRL', issueTypeId: '1', labels: [], summary: 'Add a second winter class page for Grade 10 Math II',
  description: 'Hi! We are opening one more winter class (Math II, Tue/Thu, 12 sessions). Can you add a page for it?', comments: [],
};
ITEM.requestText = `${ITEM.summary}\n${ITEM.description}`;

vi.mock('../src/lib/atlassian.js', () => ({
  readWorkItem: async () => structuredClone(ITEM),
  readConfluencePage: async () => ({ id: '42', title: 'SOW', spaceId: '9', version: 3, storage: SAMPLES.agency.storage }),
  getIssueProperty: async (key, prop) => props.get(`${key}/${prop}`) ?? null,
  setIssueProperty: async (key, prop, value) => { props.set(`${key}/${prop}`, structuredClone(value)); },
  addComment: async () => {},
  createIssue: async (fields) => {
    if (failCreate) throw Object.assign(new Error('Creating a work item failed (HTTP 400)'), { status: 400 });
    await new Promise((r) => setTimeout(r, 5));
    const key = `BRL-${100 + created.length}`;
    created.push({ key, fields });
    return { key };
  },
  linkIssues: async () => {},
  pickChangeRequestType: async () => '1',
  canBrowseProject: async () => browse,
  listWorkItems: async () => [{ key: 'BRL-1', summary: ITEM.summary, created: '2026-12-17' }, { key: 'BRL-2', summary: 'Make it nicer', created: '2026-12-17' }],
  findPageByTitle: async () => null,
  createConfluencePage: async (spaceId, title, storage, parentId) => { pages.push({ spaceId, title, storage, parentId }); return { id: '77', webui: '/p/77', base: 'https://x' }; },
}));
const pages = [];

const service = await import('../src/lib/service.js');

const OUT = {
  issueKey: 'BRL-1',
  verdict: 'OUT_OF_SCOPE',
  sowQuote: 'Winter class pages for the four classes listed in Appendix A',
  requestQuote: 'Add a second winter class page for Grade 10 Math II',
  reasoning: 'The SOW lists four classes; this is a fifth.',
  estimatedHours: 1.7,
};

beforeEach(() => {
  kv.clear(); props.clear(); created.length = 0; browse = true; failCreate = false;
  kv.set('config:BRL', { sowPageId: '42', hourlyRate: 60, currency: 'USD', incrementHours: 0.5, postComment: false, autoDraft: true });
});

describe('recordVerdict', () => {
  it('rejects a paraphrased SOW quote and stores nothing', async () => {
    const r = await service.recordVerdict({ ...OUT, sowQuote: 'Pages for four winter classes from the appendix' });
    expect(r.saved).toBe(false);
    expect(r.errors.join(' ')).toMatch(/sowQuote is not a verbatim/);
    expect(kv.has('verdict:BRL-1')).toBe(false);
  });

  it('records how often the guard sent a draft back, then clears the count', async () => {
    await service.recordVerdict({ ...OUT, sowQuote: 'Pages for four winter classes from the appendix' });
    await service.recordVerdict({ ...OUT, requestQuote: 'a page for Math II please' });
    const ok = await service.recordVerdict(OUT);
    expect(ok.saved).toBe(true);
    const stored = kv.get('verdict:BRL-1');
    expect(stored.guard.sentBack).toBe(2);
    expect(stored.guard.reasons[0]).toMatch(/^the request quote is not a word-for-word phrase/);
    expect(kv.has('reject:BRL-1')).toBe(false);
    await service.recordVerdict(OUT);
    expect(kv.get('verdict:BRL-1').guard.sentBack).toBe(0);
  });

  it('rejects IN_SCOPE backed by an exclusion clause', async () => {
    const r = await service.recordVerdict({ ...OUT, verdict: 'IN_SCOPE', sowQuote: 'New pages not listed above, new features' });
    expect(r.saved).toBe(false);
    expect(r.errors.join(' ')).toMatch(/excludes/);
  });

  it('prices in code and keeps money out of the public issue property', async () => {
    const r = await service.recordVerdict({ ...OUT, amount: 99999 });
    expect(r.saved).toBe(true);
    expect(r.billedHours).toBe(2); // 1.7 h rounded up to the 0.5 h step
    expect(r.amount).toBe('$120.00');
    const stored = kv.get('verdict:BRL-1');
    expect(stored.amount).toBe(120);
    const pub = props.get('BRL-1/tollgate.verdict');
    expect(pub).toEqual({ verdict: 'OUT_OF_SCOPE', sowClauseId: '3.1', checkedAt: stored.checkedAt, changeRequestKey: null });
  });

  it('refuses estimates above the 80 hour cap', async () => {
    const r = await service.recordVerdict({ ...OUT, estimatedHours: 400 });
    expect(r.saved).toBe(false);
  });
});

describe('createChangeRequest', () => {
  it('uses the stored verdict, not a forged issue property', async () => {
    await service.recordVerdict(OUT);
    props.set('BRL-1/tollgate.verdict', { verdict: 'OUT_OF_SCOPE', amount: 99999, billedHours: 999, changeRequestKey: null });
    const r = await service.createChangeRequest('BRL-1');
    expect(r.created).toBe(true);
    expect(r.amount).toBe('$120.00');
    expect(JSON.stringify(created[0].fields.description)).toContain('$120.00');
    expect(props.get('BRL-1/tollgate.verdict').changeRequestKey).toBe(r.changeRequestKey);
  });

  it('creates one change request when called twice at once', async () => {
    await service.recordVerdict(OUT);
    const [a, b] = await Promise.all([service.createChangeRequest('BRL-1'), service.createChangeRequest('BRL-1')]);
    expect(created).toHaveLength(1);
    expect([a.created, b.created].filter(Boolean)).toHaveLength(1);
  });

  it('releases the lock when creation fails', async () => {
    await service.recordVerdict(OUT);
    failCreate = true;
    await expect(service.createChangeRequest('BRL-1')).rejects.toThrow();
    failCreate = false;
    const r = await service.createChangeRequest('BRL-1');
    expect(r.created).toBe(true);
  });

  it('refuses work items without an out-of-scope verdict', async () => {
    const r = await service.createChangeRequest('BRL-1');
    expect(r.created).toBe(false);
  });
});

describe('getSow', () => {
  it('hides the SOW and rate from people who cannot browse the project', async () => {
    browse = false;
    const r = await service.getSow('BRL');
    expect(r.error).toBeTruthy();
    expect(r.hourlyRate).toBeUndefined();
  });

  it('returns numbered clauses and a truncation flag', async () => {
    const r = await service.getSow('BRL');
    expect(r.clauses.map((c) => c.id)).toContain('6.1');
    expect(r.truncated).toBe(false);
  });
});

describe('tollgate and gaps (service)', () => {
  it('the gate reads the stored verdict, not the public property', async () => {
    await service.recordVerdict(OUT);
    props.set('BRL-1/tollgate.verdict', { verdict: 'IN_SCOPE' });
    const r = await service.checkGate('BRL-1');
    expect(r.result).toBe(false);
    expect(r.errorMessage).toContain('$120.00');
    await service.createChangeRequest('BRL-1');
    expect((await service.checkGate('BRL-1')).result).toBe(true);
  });

  it('an in-scope verdict opens the gate only while the scope page is unchanged', async () => {
    kv.set('verdict:BRL-1', { verdict: 'IN_SCOPE', sowPageId: '42', sowVersion: 3 });
    expect((await service.checkGate('BRL-1')).result).toBe(true);
    kv.set('verdict:BRL-1', { verdict: 'IN_SCOPE', sowPageId: '42', sowVersion: 2 });
    const r = await service.checkGate('BRL-1');
    expect(r.result).toBe(false);
    expect(r.errorMessage).toContain('version 2 to 3');
    kv.delete('verdict:BRL-1');
  });

  it('a change-request label alone does not open the gate', async () => {
    ITEM.labels = ['change-request', 'tollgate'];
    ITEM.linkedKeys = ['BRL-5'];
    try {
      expect((await service.checkGate('BRL-1')).result).toBe(false);
      kv.set('verdict:BRL-5', { verdict: 'OUT_OF_SCOPE', changeRequestKey: 'BRL-1' });
      expect((await service.checkGate('BRL-1')).result).toBe(true);
    } finally {
      ITEM.labels = []; delete ITEM.linkedKeys;
    }
  });

  it('stores a proposed clause only for unclear requests, then puts it on a page under the scope page', async () => {
    kv.set('verdict:BRL-2', { verdict: 'UNCLEAR', sowClauseId: '2.2', clientQuestion: 'What should change?' });
    const bad = await service.proposeClause({ projectKey: 'BRL', issueKeys: 'BRL-2, BRL-1', proposedClause: 'Visual redesigns after sign-off are quoted separately.' });
    expect(bad.saved).toBe(false);
    const ok = await service.proposeClause({ projectKey: 'BRL', issueKeys: 'BRL-2', proposedClause: 'Visual redesigns after sign-off are quoted separately.', reason: 'BRL-2 asked for a nicer look.' });
    expect(ok.saved).toBe(true);
    const gaps = await service.getScopeGaps('BRL');
    expect(gaps.gaps[0].keys).toEqual(['BRL-2']);
    expect(gaps.proposals).toHaveLength(1);
    pages.length = 0;
    const page = await service.draftAmendmentPage('BRL');
    expect(page.created).toBe(true);
    expect(pages[0].parentId).toBe('42');
    expect(pages[0].storage).toContain('Visual redesigns after sign-off');
  });
});

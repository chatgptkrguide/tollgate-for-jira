import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SAMPLES } from '../src/domain/sample.js';
import { splitClauses, isExclusion } from '../src/domain/sow.js';

const demo = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('sample data', () => {
  it.each([
    ['agency', 'demo/sow-brightline.html', 'demo/requests.json'],
    ['team', 'demo/plan-billing.html', 'eval/team/requests.json'],
    ['retainer', 'eval/retainer/sow-smile-lane.html', 'eval/retainer/requests.json'],
  ])('%s sample matches the demo files (run scripts/build-sample.mjs after editing them)', (kind, page, reqs) => {
    expect(SAMPLES[kind].storage).toBe(demo(page));
    expect(SAMPLES[kind].requests.map((r) => r.summary)).toEqual(JSON.parse(demo(reqs)).map((r) => r.summary));
  });

  it.each(['agency', 'team'])('%s sample splits into numbered clauses with an exclusions section', (kind) => {
    const clauses = splitClauses(SAMPLES[kind].storage);
    expect(clauses.map((c) => c.id)).toContain('6.1');
    expect(isExclusion(clauses.find((c) => c.id === '6.1'))).toBe(true);
    expect(isExclusion(clauses.find((c) => c.id === '1.1'))).toBe(false);
  });
});

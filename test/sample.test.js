import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SAMPLE_SOW_STORAGE, SAMPLE_REQUESTS } from '../src/domain/sample.js';
import { splitClauses } from '../src/domain/sow.js';

describe('sample data', () => {
  it('matches the demo files', () => {
    expect(SAMPLE_SOW_STORAGE).toBe(readFileSync(new URL('../demo/sow-brightline.html', import.meta.url), 'utf8'));
    const demo = JSON.parse(readFileSync(new URL('../demo/requests.json', import.meta.url), 'utf8'));
    expect(SAMPLE_REQUESTS.map((r) => r.summary)).toEqual(demo.map((r) => r.summary));
  });
  it('splits into numbered clauses', () => {
    const ids = splitClauses(SAMPLE_SOW_STORAGE).map((c) => c.id);
    expect(ids).toContain('3.1');
    expect(ids).toContain('6.1');
  });
});

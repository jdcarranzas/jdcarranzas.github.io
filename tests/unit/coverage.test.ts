import { expect, test } from 'vitest';
import { WEEKS, hits, intervals, story, type Run } from '../../src/lib/coverage';

test.each([
  ['short', [35, 92, 94]],
  ['long', [90, 98, 98]],
] as [Run, number[]][])('the %s run has the counts of the paper', (run, counts) => {
  expect(WEEKS).toEqual([30, 100, 300]);
  expect(WEEKS.map((weeks) => hits(weeks, run))).toEqual(counts);
  WEEKS.forEach((weeks, i) => {
    const lines = intervals(weeks, run);
    expect(lines).toHaveLength(100);
    expect(lines.filter(({ misses }) => !misses)).toHaveLength(counts[i]!);
    for (const { misses, top, height } of lines) {
      expect(top < 50 && top + height > 50, 'crosses the truth').toBe(!misses);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + height).toBeLessThanOrEqual(100);
    }
  });
});

test('the text judges each count', () => {
  expect(story(30, 'short')).toMatch(/right 35 times out of 100\. That is far too confident/);
  expect(story(30, 'long')).toMatch(/right 90 times out of 100\. Close/);
  expect(story(100, 'short')).toMatch(/right 92 times out of 100\. That is a claim/);
});

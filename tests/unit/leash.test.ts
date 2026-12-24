import { expect, test } from 'vitest';
import { Leash, drawSeries, spread, weeksToSettle } from '../../src/lib/leash';

test.each([
  [1, 10],
  [2, 4],
  [3, 7],
])('after a spend shock, sessions of channel %i reaches 90%% in %i weeks', (channel, weeks) => {
  expect(weeksToSettle(channel)).toBe(weeks);
});

test('labels stay apart and inside the drawing', () => {
  expect(spread([50, 10, 12], 14, 100)).toEqual([50, 10, 24]);
  expect(spread([99, 98, 97], 14, 100)).toEqual([100, 86, 72]);
});

test('keeps its lines inside the drawing after many shocks', () => {
  const leash = new Leash(1);
  for (let i = 0; i < 30; i++) {
    leash.shock();
    leash.step();
  }
  const drawing = drawSeries(leash);
  const heights = [...drawing.matchAll(/[ML][\d.]+ (-?[\d.]+)/g)].map(([, y]) => Number(y));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(22);
  expect(Math.max(...heights)).toBeLessThanOrEqual(248);
  // Shocks in a row share one label.
  expect(drawing.match(/>shock</g)!.length).toBeLessThan(4);
});

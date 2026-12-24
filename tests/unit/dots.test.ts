import { expect, test } from 'vitest';
import { scatter, step } from '../../src/lib/dots';

const everywhere = () => 0 as const;

test.each([
  ['a small panel, at the minimum', 200, 150, 1600],
  ['a phone', 308, 231, 2134],
  ['the desktop', 416, 312, 3894],
  ['a huge panel, at the maximum', 900, 675, 6000],
])('%s has 0.03 dots per square pixel, and 35%% more in the halo', (_, width, height, inner) => {
  expect(scatter(width, height, everywhere).count).toBe(inner + Math.round(inner * 0.35));
});

test('dots move away from the pointer, come back and stop', () => {
  const dots = scatter(308, 231, everywhere);
  const pointer = { x: 154, y: 115 };
  const near = () => {
    let found = 0;
    for (let i = 0; i < dots.count; i++)
      if (Math.hypot(dots.x[i]! - pointer.x, dots.y[i]! - pointer.y) < 12) found++;
    return found;
  };
  const before = near();
  expect(before).toBeGreaterThan(5);
  for (let i = 0; i < 60; i++) expect(step(dots, pointer, 48)).toBe(true);
  expect(near()).toBeLessThan(before / 4);

  let steps = 0;
  while (step(dots, null, 48)) expect(++steps).toBeLessThan(300);
  expect(near()).toBeGreaterThan(before * 0.8);
});

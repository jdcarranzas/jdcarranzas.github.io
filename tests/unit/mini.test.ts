import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, test } from 'vitest';
import { nextShown } from '../../src/lib/browse';
import { MINIS, drawMini, zoneOf } from '../../src/lib/mini';

test('every featured project has a toy, and earlier work has none', () => {
  const featured = globSync('content/projects/*.json')
    .filter((file) => (JSON.parse(readFileSync(file, 'utf8')) as { card: unknown }).card)
    .map((file) => basename(file, '.json'));
  expect(Object.keys(MINIS).sort()).toEqual(featured.sort());
  expect(Math.max(...drawMini('run-forest-run', 2))).toBe(0);
  expect(Math.max(...drawMini(undefined, 2))).toBe(0);
});

test('every toy draws at any time, moves, and stays between 0 and 1', () => {
  for (const id of Object.keys(MINIS)) {
    const seen = new Set<string>();
    for (let t = 0; t < 20; t += 0.5) {
      const dots = drawMini(id, t);
      expect(Math.max(...dots), `${id} at ${t} s`).toBeGreaterThan(0.6);
      expect(Math.max(...dots), `${id} at ${t} s`).toBeLessThanOrEqual(1);
      seen.add(dots.join());
    }
    expect(seen.size, id).toBeGreaterThan(5);
  }
});

test('the toy is under the text and out of the box on top', () => {
  const panel = { left: 0, top: 0, right: 270, bottom: 470 };
  expect(zoneOf(panel, 130)).toEqual({ x: 0, y: 130, width: 270, height: 340 });
  const below = { left: 36, top: 394, right: 390, bottom: 700 };
  expect(zoneOf(panel, 130, below)).toEqual({ x: 0, y: 130, width: 270, height: 264 });
  const beside = { left: 200, top: 70, right: 1000, bottom: 900 };
  expect(zoneOf(panel, 130, beside)).toEqual({ x: 0, y: 130, width: 200, height: 340 });
  const apart = { left: 400, top: 0, right: 900, bottom: 900 };
  expect(zoneOf(panel, 130, apart).width).toBe(270);
});

test('the arrows skip what the filter hides, and go round', () => {
  expect(nextShown([false, false, false], 3, 1)).toBe(0);
  expect(nextShown([false, false, false], -1, -1)).toBe(2);
  expect(nextShown([false, true, true, false], 1, 1)).toBe(3);
  expect(nextShown([true, false, true], 2, 1)).toBe(1);
  expect(nextShown([true, true], 0, 1)).toBe(-1);
});

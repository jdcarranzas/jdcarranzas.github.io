import { expect, test } from 'vitest';
import { keyTarget, nearest, settle } from '../../src/lib/slider';

const range = { min: -60, max: 420, step: 15, page: 60 };

test.each([
  [37.4, 30],
  [37.6, 45],
  [-8, -15],
  [-999, -60],
  [999, 420],
])('%f settles on %f', (value, valid) => {
  expect(nearest(value, range)).toBe(valid);
});

test('valid values are counted from the minimum', () => {
  expect(nearest(3.2, { min: 1, max: 10, step: 2, page: 4 })).toBe(3);
});

test.each([
  ['ArrowRight', 45],
  ['ArrowUp', 45],
  ['ArrowLeft', 15],
  ['ArrowDown', 15],
  ['PageUp', 90],
  ['PageDown', -30],
  ['Home', -60],
  ['End', 420],
  ['Tab', undefined],
  ['constructor', undefined],
])('%s goes from 30 to %s', (key, to) => {
  expect(keyTarget(key, 30, range)).toBe(to);
});

test('keys stop at the limits', () => {
  expect(keyTarget('ArrowRight', 420, range)).toBe(420);
  expect(keyTarget('PageDown', -30, range)).toBe(-60);
});

test('settles in 180 ms, fast first and slow at the end', () => {
  expect(settle(10, 20, 0)).toBe(10);
  expect(settle(10, 20, 90)).toBeCloseTo(18.75);
  expect(settle(10, 20, 179)).toBeLessThan(20);
  expect(settle(10, 20, 180)).toBe(20);
});

import { expect, test } from 'vitest';
import { showThree } from '../../src/lib/pick';

const cards = (length: number) => Array.from({ length }, () => ({ hidden: true }));
const shown = (list: { hidden: boolean }[]) => list.filter(({ hidden }) => !hidden).length;

test('shows three different cards, or all when there are fewer', () => {
  for (const length of [0, 1, 2, 3, 5]) {
    const list = cards(length);
    showThree(list);
    expect(shown(list)).toBe(Math.min(3, length));
  }
});

test('every card has its turn', () => {
  const first = cards(5);
  showThree(first, () => 0);
  expect(first.map(({ hidden }) => hidden)).toEqual([false, false, false, true, true]);
  const last = cards(5);
  showThree(last, () => 0.999);
  expect(last.map(({ hidden }) => hidden)).toEqual([true, true, false, false, false]);
});

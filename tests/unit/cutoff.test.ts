import { expect, test } from 'vitest';
import data from '../../src/data/ai-news-agent.json';
import {
  SCORES,
  cases,
  fate,
  figures,
  keeps,
  result,
  right,
  round,
  storyAt,
  tally,
} from '../../src/lib/cutoff';

test('the golden set has 30 headlines, 16 of them relevant', () => {
  expect(cases).toHaveLength(30);
  expect(cases.filter(({ relevant }) => relevant)).toHaveLength(16);
  expect(cases.every(({ score }) => SCORES.includes(score))).toBe(true);
});

test.each([
  [1, '0.968', 1],
  [2, '0.968', 1],
  [3, '0.968', 1],
  [4, '0.968', 1],
  [5, '0.968', 1],
  [6, '0.968', 1],
  [7, '0.968', 1],
  [8, '0.897', 3],
  [9, '0.316', 13],
  [10, '0.118', 15],
])('with a cutoff of %i, F1 is %s and %i good stories are lost', (cutoff, f1, lost) => {
  expect(figures(cutoff)).toMatchObject({ f1, lost, wrong: 0, precision: '100.0%' });
  expect(cases.filter((one) => one.relevant && !keeps(one, cutoff))).toHaveLength(lost);
  if (cutoff > 6) expect(storyAt(cutoff)).toContain(`loses ${lost} of 16`);
  if (cutoff < 6) expect(storyAt(cutoff)).toContain('must also say “relevant”');
});

test('the published F1 and the note of the map are the ones of the golden set', () => {
  expect(data.filterF1.toFixed(3)).toBe(figures(6).f1);
  const { lost, wrong } = figures(6);
  const score = data.map.scenarios.find(({ when }) => when.request === 'score')!;
  expect(JSON.stringify(score.stations)).toContain(`${30 - lost - wrong} of 30 right`);
});

test('each headline says what happens to it', () => {
  expect(fate(cases[0]!, 6)).toBe('Labelled relevant, and with this cutoff it is kept.');
  expect(fate(cases[6]!, 8)).toBe('Labelled relevant, and with this cutoff it is lost.');
  expect(fate(cases[1]!, 6)).toBe('Labelled not relevant, and with this cutoff it is left out.');
  expect(fate(cases[12]!, 6)).toBe('With this cutoff it is lost.');
});

test('the filter gets 7 of the 8 headlines of the game right, and 29 of the 30', () => {
  expect(new Set(round.map(({ title }) => title)).size).toBe(8);
  expect(round.filter((one) => right(one, 6))).toHaveLength(7);
  expect(cases.filter((one) => right(one, 6))).toHaveLength(29);
  expect(result([]).note).toContain('Over all 30, it gets 29 right');
});

test.each([
  [8, 'you beat the filter'],
  [7, 'it’s a tie'],
  [6, 'the filter wins'],
  [0, 'the filter wins'],
])('with %i right, %s', (hits, count) => {
  const mine = round.map((_, i) => i < hits);
  expect(result(mine)).toMatchObject({ count, title: `You ${hits}, the filter 7` });
  expect(tally('you', mine)).toBe(`you: ${hits} right of 8`);
});

import { expect, test } from 'vitest';
import data from '../../src/data/journey-analytics.json';
import { Simulation, exactRate, tally } from '../../src/lib/journey';
import { hiddenThings, journeys } from '../../src/lib/planted';

const { network } = data;

test('ten pages, and every session that enters one goes on, leaves or registers', () => {
  const { pages, entries, links, exits, elsewhere, goal, observed } = network;
  expect(pages).toHaveLength(10);
  const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);
  const entered = sum(entries.map(({ sessions }) => sessions));
  expect(entered + elsewhere).toBe(observed.sessions);
  expect(sum(exits) + observed.registered).toBe(entered);
  pages.forEach(({ name }, page) => {
    const into =
      (entries.find((entry) => entry.page === page)?.sessions ?? 0) +
      sum(links.filter(({ to }) => to === page).map(({ count }) => count));
    const out = exits[page]! + sum(links.filter(({ from }) => from === page).map((l) => l.count));
    expect(into, name).toBe(page === goal ? observed.registered : out);
  });
});

test('the counts give the observed rate', () => {
  const { registered, sessions, rate } = network.observed;
  expect(100 * exactRate()).toBeCloseTo(4.536, 3);
  expect(exactRate()).toBeCloseTo(registered / sessions, 6);
  expect((100 * registered) / sessions).toBeCloseTo(rate, 1);
});

test('without drawing, 200,000 sessions register at the observed rate', () => {
  const simulation = new Simulation();
  while (simulation.sessions < 200_000) simulation.step(0.05);
  const rate = (100 * simulation.registered) / simulation.sessions;
  // Tolerance written before the first run: the 95% interval of what was observed.
  expect(rate).toBeGreaterThanOrEqual(network.observed.low);
  expect(rate).toBeLessThanOrEqual(network.observed.high);
});

test('the counter starts without a rate', () => {
  expect(tally(new Simulation())).toEqual(['simulated sessions 0', 'reached registration 0 (–)']);
});

test('88 hidden things: 15 problems in each journey, and 8, 6, 6 and 8 behaviours', () => {
  const kinds = (kind: string) =>
    journeys.map(({ items }) => items.filter((item) => item.kind === kind).length);
  expect(kinds('data problem')).toEqual([15, 15, 15, 15]);
  expect(kinds('behaviour')).toEqual([8, 6, 6, 8]);
  expect(hiddenThings).toBe(88);
  for (const { items } of journeys)
    for (const item of items)
      for (const [part, text] of Object.entries(item))
        expect(text, `${item.name} ${part}`).toMatch(/\w/);
  const { journey, item } = data.planted.opened;
  expect(journeys[journey]!.items[item]!.name).toBe('A page that helps');
});

test('the credit of every page is inside its interval', () => {
  for (const { page, value, low, high } of data.credit) {
    expect(low, page).toBeLessThan(value);
    expect(high, page).toBeGreaterThan(value);
  }
});

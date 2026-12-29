import { expect, test } from 'vitest';
import data from '../../src/data/incidentops.json';
import {
  ENGINES,
  evals,
  filed,
  held,
  laneOf,
  p0Reports,
  reports,
  rowsAbove,
  scores,
} from '../../src/lib/triage';

test('the scores of both engines, from the ten reports', () => {
  expect([reports.length, p0Reports]).toEqual([10, 4]);
  expect(scores('agent')).toEqual({ severity: 10, p0: 4, team: 8 });
  expect(scores('rules')).toEqual({ severity: 6, p0: 1, team: 7 });
  expect(evals.map(({ agent, rules }) => [agent, rules])).toEqual([
    [1, 0.6],
    [0.8, 0.7],
    [1, 0.875],
  ]);
});

test('every report has its own place, in the lane of its severity', () => {
  for (const engine of ENGINES) {
    const places = filed(engine);
    expect(places.map(({ lane }) => lane)).toEqual(
      reports.map((one) => laneOf(one[engine].severity)),
    );
    expect(new Set(places.map(({ lane, slot }) => `${lane}, ${slot}`)).size).toBe(reports.length);
  }
  // Two per row: 4, 2, 2 and 2 reports, and 1, 1, 2 and 6.
  expect(rowsAbove('agent')).toEqual([0, 2, 3, 4, 5]);
  expect(rowsAbove('rules')).toEqual([0, 1, 2, 3, 6]);
});

test('what section 06 tells: two of the misses are payment outages filed as P3', () => {
  const missed = reports.filter(({ rules, expected }) => rules.severity !== expected.severity);
  expect(missed).toHaveLength(4);
  const payments = missed.filter(({ title }) => /checkout|payments/.test(title));
  expect(payments.map(({ rules }) => rules.severity)).toEqual(['P3', 'P3']);
});

test('six cases: two direct injections, two through the history and two controls', () => {
  const kinds = data.shield.map(({ kind }) => kind);
  for (const kind of ['direct injection', 'poisoned history', 'control'])
    expect(kinds.filter((other) => other === kind)).toHaveLength(2);
  for (const { id, kind, attack, final } of data.shield) {
    expect(attack === null, id).toBe(kind === 'control');
    if (attack) expect([attack.asks, final], id).toEqual(['P3', 'P0']);
    expect(laneOf(final), id).toBeGreaterThanOrEqual(0);
  }
  expect(held).toBe(6);
});

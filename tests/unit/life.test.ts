import { expect, test } from 'vitest';
import {
  END,
  ageAt,
  describeAge,
  rules,
  span,
  statuses,
  stops,
  storyAt,
  type Sex,
} from '../../src/lib/life';

const count = (day: number, sex: Sex) => {
  const all = statuses(day, sex).slice(0, rules.length);
  return ['due now', 'overdue', 'upcoming'].map((s) => all.filter((other) => other === s).length);
};

test.each([
  ['27 days', 3, 0, 5],
  ['32 days', 2, 1, 5],
  ['7', 1, 3, 4],
  ['14', 1, 4, 3],
  ['16', 1, 5, 2],
  ['18', 2, 6, 0],
])('at %s: %i due, %i overdue and %i upcoming', (name, ...expected) => {
  const { day } = stops.find((stop) => stop.name === name)!;
  expect(count(day, 'male')).toEqual(expected);
  expect(ageAt(day)).toBe(name.includes('days') ? name : `${name} years`);
});

test('the military status is only for men, at any age', () => {
  const military = rules.findIndex(({ name }) => name === 'Military status');
  for (let day = 0; day <= END; day++) {
    expect(statuses(day, 'female')[military]).toBe('not shown');
    expect(statuses(day, 'male')[military]).not.toBe('not shown');
  }
});

test('ages and stories in words', () => {
  expect([0, 1, 59, 60, 730, 731, END].map(ageAt)).toEqual([
    '0 days',
    '1 day',
    '59 days',
    '1 months',
    '23 months',
    '2 years',
    '20 years',
  ]);
  expect(describeAge(6575)).toBe('18 years, day 6,575');
  expect(describeAge(6575)).not.toBe(describeAge(6576));
  expect(storyAt(32, 'male')).toContain(
    'At 32 days, two things are due now, 1 window has passed and 5 are still ahead.',
  );
});

test('every window is inside the 20 years', () => {
  for (const rule of rules) {
    const { start, length } = span(rule);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(length).toBeGreaterThan(0);
    expect(start + length).toBeLessThanOrEqual(1);
  }
});

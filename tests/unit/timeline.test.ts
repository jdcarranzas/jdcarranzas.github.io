import { existsSync, statSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import {
  END,
  START,
  companionsAt,
  dateOf,
  jobs,
  lineOf,
  mainAt,
  milestones,
  monthOf,
  nearest,
  studies,
} from '../../src/lib/timeline';
import { dateAt, yearsFor } from '../../src/lib/timeline-chart';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test('7 milestones in order and 11 studies, each with its dates and its logo', () => {
  expect(milestones).toHaveLength(7);
  expect(studies).toHaveLength(11);
  expect(milestones.map(({ from }) => from)).toEqual(
    milestones.map(({ from }) => from).toSorted((a, b) => a - b),
  );
  for (const { title, from, to, logo } of [...milestones, ...studies]) {
    expect(from, title).toBeGreaterThanOrEqual(START);
    expect(to, title).toBeGreaterThan(from);
    expect(existsSync(`src/logos/${logo}.webp`), title).toBe(true);
  }
  expect(new Set([...milestones, ...studies].map(({ logo }) => logo)).size).toBe(8);
  expect(statSync('src/logos/banrep.webp').size).toBeLessThanOrEqual(20_000);
});

test.each([
  [2016, 'B.Sc. Economics', []],
  [2019.75, 'Personal Bank Intern', ['B.Sc. Economics']],
  [2020.35, 'Financial stability research', ['B.Sc. Economics', 'From Concept']],
  [2021.25, 'Senior Data Analyst', ['M.Sc. Statistics', 'Machine Learning']],
  [2024.2, 'Senior Data Analyst', ['M.Sc. Statistics', 'Techniques and Models']],
  [2024.75, 'Modelling & Data Science Expert', ['M.Sc. Statistics']],
  [2026.75, 'Senior Data Scientist', ['Software Architecture', 'DevOps']],
])('in %d, the job is the main panel and the studies go below', (date, title, below) => {
  expect(mainAt(date).title).toBe(title);
  const now = companionsAt(date);
  expect(now).toHaveLength(below.length);
  now.forEach((study, i) => expect(study.title).toContain(below[i]));
});

test('Kinesso starts in November 2020', () => {
  const kinesso = jobs.find(({ place }) => place === 'Kinesso')!;
  expect(kinesso.from).toBe(2020.83);
  expect(monthOf(kinesso.from)).toBe('Nov 2020');
  expect(mainAt(2020.8).place).toBe('Banco de la República');
  expect(mainAt(2020.83).place).toBe('Kinesso');
});

test('two companions at the same time never share a line, and there are never three', () => {
  for (let date = START; date <= END; date += 0.01) {
    for (const chosen of [undefined, ...milestones]) {
      const lines = companionsAt(date, mainAt(date, chosen)).map(lineOf);
      expect(new Set(lines).size, `${date}, ${chosen?.title}`).toBe(lines.length);
    }
  }
});

test('choosing a milestone shows it, and the M.Sc. has the job of that time below', () => {
  for (const milestone of milestones) {
    expect(mainAt(dateOf(milestone), milestone)).toBe(milestone);
    expect(nearest(milestone.from)).toBe(milestone);
  }
  const masters = milestones.find(({ title }) => title === 'M.Sc. Statistics')!;
  const date = dateOf(masters);
  expect(companionsAt(date, masters).map(({ title }) => title)).toEqual([
    'Senior Data Analyst',
    'Diploma · Machine Learning and Data Science',
  ]);
  // Traveling to the same date, the job is still first; and a degree that ended gives way.
  expect(mainAt(date).title).toBe('Senior Data Analyst');
  expect(mainAt(2026, masters).title).toBe('Senior Data Scientist');
});

test.each([
  ['2026-12-31T23:59:59Z', 2026.95, 'Dec 2026', 2],
  ['2027-01-01T00:00:00Z', 2027.03, 'Jan 2027', 0],
  ['2027-12-31T23:59:59Z', 2027.95, 'Dec 2027', 0],
])('built on %s, it ends that month, in the current job', async (built, end, month, studying) => {
  vi.stubGlobal('BUILD_DATE', built);
  vi.resetModules();
  const line = await import('../../src/lib/timeline');
  const chart = await import('../../src/lib/timeline-chart');
  expect(line.END).toBe(end);
  expect(line.monthOf(line.END)).toBe(month);
  expect(line.mainAt(line.END).title).toBe('Senior Data Scientist');
  expect(line.companionsAt(line.END)).toHaveLength(studying);
  const year = Math.floor(end);
  expect(chart.dateAt(900, 320)).toBe(end);
  expect(chart.yearsFor(1200)).toEqual(Array.from({ length: year - 2014 }, (_, i) => year - i));
  expect(chart.yearsFor(320)[0]).toBe(year);
});

test('the ends of the chart are the ends of the dates, and the years do not overlap', () => {
  expect(dateAt(-50, 320)).toBe(START);
  expect(dateAt(900, 320)).toBe(END);
  const years = yearsFor(320);
  years.slice(1).forEach((year, i) => expect(years[i]! - year).toBeGreaterThanOrEqual(2));
});

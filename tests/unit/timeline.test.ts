import { existsSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  END,
  START,
  dateOf,
  jobs,
  lineOf,
  mainAt,
  milestones,
  monthOf,
  nearest,
  studies,
  studiesAt,
} from '../../src/lib/timeline';
import { dateAt, yearsFor } from '../../src/lib/timeline-chart';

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
  const now = studiesAt(date);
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

test('two studies at the same time never share a line, and there are never three', () => {
  for (let date = START; date <= END; date += 0.01) {
    const lines = studiesAt(date).map(lineOf);
    expect(new Set(lines).size, String(date)).toBe(lines.length);
  }
});

test('choosing a milestone shows it; the M.Sc. shows below the job of that time', () => {
  for (const milestone of milestones) {
    const date = dateOf(milestone);
    const shown = [mainAt(date), ...studiesAt(date)].map(({ title }) => title);
    expect(shown).toContain(milestone.title);
    expect(nearest(milestone.from)).toBe(milestone);
  }
});

test('the ends of the chart are the ends of the dates, and the years do not overlap', () => {
  expect(dateAt(-50, 320)).toBe(START);
  expect(dateAt(900, 320)).toBe(END);
  expect(yearsFor(1200)).toHaveLength(12);
  expect(yearsFor(320)).toEqual([2026, 2024, 2022, 2020, 2018, 2016]);
});

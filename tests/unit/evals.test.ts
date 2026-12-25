import { expect, test } from 'vitest';
import data from '../../src/data/siembra-futuro.json';
import { patches, tally, verdict } from '../../src/lib/evals';

test('26 patches, 6 of them with a planted defect', () => {
  expect(patches).toHaveLength(26);
  expect(patches.filter(({ planted }) => planted)).toHaveLength(6);
  for (const { scores, what } of patches) {
    expect(scores).toHaveLength(data.evals.criteria.length);
    expect(scores.every((score) => score >= 1 && score <= 5)).toBe(true);
    expect(what).not.toBe('');
  }
});

test('the patch open at first has no planted defect', () => {
  expect(data.evals.opened).toBe(11);
  expect(patches[data.evals.opened - 1]!.planted).toBe(false);
});

test.each([
  ['script', 4, 0],
  ['judge', 6, 1],
  ['person', 1, 1],
] as const)('%s catches %i of 6, with %i false alarms', (grader, caught, falseAlarms) => {
  expect(tally(grader)).toEqual({ caught, planted: 6, falseAlarms });
});

test('the person graded 12, and the others do not count as approved', () => {
  const graded = patches.filter(({ person }) => person !== null);
  expect(graded).toHaveLength(data.judge.cases);
  expect(patches.filter(({ person }) => verdict(person).name === 'ungraded')).toHaveLength(14);
  expect(verdict(null).sign).not.toBe(verdict(true).sign);

  // What the note of the page says: they agreed on 6 of 12, no more than by chance.
  const agreed = graded.filter(({ judge, person }) => judge === person).length / graded.length;
  const yes = (grader: 'judge' | 'person') =>
    graded.filter((patch) => patch[grader]).length / graded.length;
  const chance = yes('judge') * yes('person') + (1 - yes('judge')) * (1 - yes('person'));
  expect(agreed * graded.length).toBe(6);
  expect((agreed - chance) / (1 - chance)).toBeCloseTo(data.judge.kappa);
});

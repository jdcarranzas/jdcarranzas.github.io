import { expect, test } from 'vitest';
import { below, density, quantile } from '../../src/lib/beta';
import { START, draw, result, valid, words, type Belief } from '../../src/lib/belief';

const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
/** With whole parameters, the beta is a sum of a binomial: the exact answer, by another way. */
const binomial = (x: number, a: number, b: number) => {
  const n = a + b - 1;
  let sum = 0;
  for (let k = a; k <= n; k++) sum += choose(n, k) * x ** k * (1 - x) ** (n - k);
  return sum;
};

test.each([
  [11, 19],
  [2, 8],
  [1, 1],
  [3, 60],
  [57, 3],
])('Beta(%i, %i) agrees with the exact formula', (a, b) => {
  for (const x of [0.001, 0.05, 0.2, 0.37, 0.5, 0.8, 0.97, 0.999])
    expect(below(x, a, b), `${x}`).toBeCloseTo(binomial(x, a, b), 10);
  const constant = a * choose(a + b - 1, a);
  expect(density(0.3, a, b)).toBeCloseTo(constant * 0.3 ** (a - 1) * 0.7 ** (b - 1), 9);
});

test('the quantiles with a closed form, also where the density is infinite', () => {
  for (const q of [0.025, 0.5, 0.975])
    for (const shape of [0.1, 0.7, 1, 12, 160]) {
      expect(quantile(q, shape, 1)).toBeCloseTo(q ** (1 / shape), 12);
      expect(quantile(q, 1, shape)).toBeCloseTo(1 - (1 - q) ** (1 / shape), 12);
    }
  for (const x of [1e-9, 0.2, 0.61, 0.99])
    expect(below(x, 0.1, 2)).toBeCloseTo(x ** 0.1 * (1 + 0.1 * (1 - x)), 12);
});

test('the first values are those of the story', () => {
  expect(words(START).story).toBe(
    'You guessed 20%. Then 9 of 20 visitors signed up, which is 45%. Put together: about 37%, very likely between 21% and 54%.',
  );
  expect(words(START).guess).toBe('your guess weighs 33%');
  expect(words(START).data).toBe('the data weigh 67%');
});

test('without visitors nothing is divided by zero, and the text says so', () => {
  const none = { ...START, visitors: 0, signUps: 0 };
  expect(words(none).story).toMatch(/^No visitors yet, so all you have is your guess: 20%, /);
  expect(words(none).guess).toBe('your guess weighs 100%');
});

test('a grid of 361 points is not enough where the density is infinite', () => {
  // With it, the canvas said 61%.
  expect(words({ guess: 5, sure: 2, visitors: 0, signUps: 0 }).story).toContain('0% and 48%');
});

const extremes: Belief[] = [5, 95].flatMap((guess) =>
  [2, 60].flatMap((sure) =>
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [100, 0],
      [100, 100],
    ].map(([visitors, signUps]) => ({
      guess,
      sure,
      visitors: visitors!,
      signUps: signUps!,
    })),
  ),
);
test.each(extremes)(
  'at $guess% × $sure, $signUps of $visitors: 95% inside, and drawn',
  (belief) => {
    const { low, high, mean } = result(belief);
    const a = (belief.guess / 100) * belief.sure + belief.signUps;
    const b = belief.sure + belief.visitors - a;
    expect(mean).toBeCloseTo(a / (a + b), 12);
    expect(low).toBeGreaterThanOrEqual(0);
    expect(high).toBeLessThanOrEqual(1);
    expect(high).toBeGreaterThan(low);
    // Beyond the last number a computer can tell from 1 there is still some probability left.
    if (high < 1 - 1e-12) expect(below(high, a, b) - below(low, a, b)).toBeCloseTo(0.95, 9);
    expect(words(belief).story + draw(belief)).not.toMatch(/NaN|Infinity|undefined/);
  },
);

test('the texts use the nearest valid values, never more sign-ups than visitors', () => {
  expect(valid({ guess: 22.6, sure: 9.5, visitors: 12.4, signUps: 12.4 })).toEqual({
    guess: 25,
    sure: 10,
    visitors: 12,
    signUps: 12,
  });
  expect(valid({ ...START, visitors: 0.2, signUps: 0.2 })).toMatchObject({
    visitors: 0,
    signUps: 0,
  });
});

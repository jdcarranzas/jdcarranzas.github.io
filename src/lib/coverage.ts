/** One hundred intervals that claim to contain the truth, and how many do: Table 1 of the paper. */
import { coverage } from '../data/bayesian-cointegrated-panels.json';

export const WEEKS = coverage.map(({ weeks }) => weeks);
export const RUNS = { short: 'short-run effects', long: 'long-run leash' };
export type Run = keyof typeof RUNS;

export const hits = (weeks: number, run: Run) =>
  parseInt(coverage.find((row) => row.weeks === weeks)![run]);

// Illustrative from here on: where each line is and how long. Always the same ones.
let seed = 11;
const random = Array.from({ length: 300 }, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
/** Order in which the lines start to contain the truth. */
const rank: number[] = [];
Array.from({ length: 100 }, (_, i) => i)
  .sort((a, b) => random[a]! - random[b]!)
  .forEach((line, i) => (rank[line] = i));
/** Shorter with more weeks. In percent of the height, like all that follows. */
const LENGTHS = [46, 30, 18];

/** The truth is at 50. */
export function intervals(weeks: number, run: Run) {
  const right = hits(weeks, run);
  return rank.map((order, i) => {
    const misses = order >= right;
    const length = LENGTHS[WEEKS.indexOf(weeks)]! * (0.85 + 0.3 * random[100 + i]!);
    // A longer one would touch the truth: it does not fit on one side.
    const height = misses ? Math.min(44, length) : length;
    const side = random[200 + i]! * 2 - 1;
    const middle = misses
      ? (side < 0 ? -1 : 1) * Math.min(height / 2 + 3 + 9 * Math.abs(side), 49 - height / 2)
      : side * height * 0.4;
    return { misses, height, top: 50 + middle - height / 2 };
  });
}

export function story(weeks: number, run: Run) {
  const right = hits(weeks, run);
  const verdict =
    right < 80
      ? 'That is far too confident, so I wouldn’t use it.'
      : right < 92
        ? 'Close, but still a little too sure of itself.'
        : 'That is a claim I can stand behind.';
  return `With ${weeks} weeks of data, I say 95% and I’m right ${right} times out of 100. ${verdict}`;
}
export const alt = (weeks: number, run: Run) =>
  `One hundred intervals, ${hits(weeks, run)} of them contain the true value.`;

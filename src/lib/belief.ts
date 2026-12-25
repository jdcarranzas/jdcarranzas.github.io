/** The toy of Research: a guess, some visitors, and what to believe now. Beta-binomial. */
import { density, quantile } from './beta';
import { line, svg } from './plot';
import { nearest, type Range } from './slider';

/** Guess in percent, how sure (it weighs like that many visitors), visitors and sign-ups. */
export interface Belief {
  guess: number;
  sure: number;
  visitors: number;
  signUps: number;
}
export const START: Belief = { guess: 20, sure: 10, visitors: 20, signUps: 9 };
export const RANGES: Record<keyof Belief, Range> = {
  guess: { min: 5, max: 95, step: 5, page: 25 },
  sure: { min: 2, max: 60, step: 1, page: 5 },
  visitors: { min: 0, max: 100, step: 1, page: 5 },
  /** Its real maximum is the number of visitors. */
  signUps: { min: 0, max: START.visitors, step: 1, page: 5 },
};

/** The two parameters of each curve. */
function curves({ guess, sure, visitors, signUps }: Belief) {
  const a = (guess / 100) * sure;
  const b = sure - a;
  return {
    prior: [a, b],
    data: [signUps + 1, visitors - signUps + 1],
    posterior: [a + signUps, b + visitors - signUps],
  } as const;
}

export function result(belief: Belief) {
  const [a, b] = curves(belief).posterior;
  return {
    mean: a / (a + b),
    low: quantile(0.025, a, b),
    high: quantile(0.975, a, b),
    /** Part of the result that comes from the guess. */
    weight: belief.sure / (belief.sure + belief.visitors),
  };
}

/** The valid values nearest to where the sliders are. */
export function valid(belief: Belief): Belief {
  const visitors = nearest(belief.visitors, RANGES.visitors);
  return {
    guess: nearest(belief.guess, RANGES.guess),
    sure: nearest(belief.sure, RANGES.sure),
    visitors,
    signUps: Math.min(visitors, Math.round(belief.signUps)),
  };
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
export const labels = {
  guess: (value: number) => `${value}%`,
  sure: (value: number) => `like ${value} visitors`,
  visitors: String,
  signUps: String,
};

/** Takes valid values. */
export function words(belief: Belief) {
  const { guess, visitors, signUps } = belief;
  const { mean, low, high, weight } = result(belief);
  const range = `very likely between ${percent(low)} and ${percent(high)}.`;
  return {
    story: visitors
      ? `You guessed ${guess}%. Then ${signUps} of ${visitors} visitors signed up, which is ${percent(signUps / visitors)}. Put together: about ${percent(mean)}, ${range}`
      : `No visitors yet, so all you have is your guess: ${guess}%, ${range}`,
    alt: `Three curves over the sign-up rate. Your guess is centred on ${guess}%, and the updated belief on ${percent(mean)}, with a 95% interval from ${percent(low)} to ${percent(high)}.`,
    guess: `your guess weighs ${percent(weight)}`,
    data: `the data weigh ${100 - Math.round(weight * 100)}%`,
  };
}

const WIDTH = 720;
const HEIGHT = 280;
const POINTS = Array.from({ length: 361 }, (_, i) => (i + 0.5) / 361);

export function draw(belief: Belief) {
  const drawn = Object.entries(curves(belief)).map(([name, [a, b]]) => ({
    name,
    heights: POINTS.map((x) => density(x, a, b)),
  }));
  // Near the ends a curve can be infinite: there it leaves the drawing.
  const top = 1.08 * Math.max(...drawn.flatMap(({ heights }) => heights.slice(8, -8)));
  const { low, high } = result(belief);
  return svg(
    WIDTH,
    HEIGHT,
    `<rect x="${low * WIDTH}" width="${(high - low) * WIDTH}" height="${HEIGHT}"/>` +
      drawn
        .map(({ name, heights }) => {
          const points = heights.map((height, i) => [
            POINTS[i]! * WIDTH,
            HEIGHT * (1 - Math.min(1.05, height / top)),
          ]);
          return `<path class="${name}" d="${line(points)}"/>`;
        })
        .join(''),
  );
}

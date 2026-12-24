export interface Job {
  name: string;
  /** Seconds since the run started. */
  start: number;
  seconds: number;
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(100 + (seconds % 60)).slice(1)}`;

/** Bars that cover the whole run: each one starts where the last one ended, so it includes the wait for its runner. */
export function timeline(jobs: Job[]) {
  let end = 0;
  const bars = jobs.map(({ name, start, seconds }) => {
    const bar = { name, seconds, from: end, wait: start - end, to: start + seconds };
    end = bar.to;
    return bar;
  });
  const longest = bars.reduce((a, b) => (b.wait > a.wait ? b : a));
  return {
    total: end,
    /** A wait of a minute or more is worth telling. */
    longest: longest.wait >= 60 ? longest : null,
    bars,
  };
}

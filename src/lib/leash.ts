import data from '../data/bayesian-cointegrated-panels.json';

export const METRICS = ['spend', 'impressions', 'clicks', 'sessions'];
export const CHANNELS = [1, 2, 3];
const WEEKS = 110;
const SHOCK = 1.1;

/** Four metrics tied to a shared trend: each one follows the one before at the speed of its channel. */
export class Leash {
  history: number[][] = [];
  shocks: number[] = [];
  low = 0;
  high = 0;
  private levels = [0, 0, 0, 0];
  private pending = 0;
  private seed = 7;

  constructor(
    readonly channel: number,
    private noise = 1,
  ) {
    for (let week = 0; week < WEEKS; week++) {
      if (week === 60) this.shock();
      this.step();
    }
    [this.low, this.high] = this.range();
  }

  shock() {
    this.pending += SHOCK;
    this.shocks.push(this.history.length);
  }

  step() {
    const speeds = data.leash.speeds[this.channel - 1]!;
    const levels = this.levels;
    levels[0]! += this.pending + 0.045 * this.noise * this.gauss();
    this.pending = 0;
    for (let k = 1; k < 4; k++)
      levels[k]! +=
        speeds[k - 1]! * (levels[k - 1]! - levels[k]!) + 0.035 * this.noise * this.gauss();
    this.history.push([...levels]);
    if (this.history.length > WEEKS) {
      this.history.shift();
      this.shocks = this.shocks.map((week) => week - 1).filter((week) => week >= 0);
    }
    // The scale eases into the new range, and never cuts a line.
    const [low, high] = this.range();
    this.low = Math.min(low, this.low + (low - this.low) * 0.06);
    this.high = Math.max(high, this.high + (high - this.high) * 0.06);
  }

  private range(): [number, number] {
    const values = this.history.flatMap((row) => row.map(offset));
    return [Math.min(...values), Math.max(...values)];
  }

  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  private gauss() {
    const u = Math.max(1e-9, this.random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * this.random());
  }
}

/** Metrics are drawn one unit apart. */
const offset = (value: number, k: number) => value + 1.5 - k;

/** Weeks until sessions covers 90% of a spend shock, without noise. */
export function weeksToSettle(channel: number): number {
  const leash = new Leash(channel, 0);
  const before = leash.history.at(-1)![3]!;
  leash.shock();
  for (let weeks = 1; ; weeks++) {
    leash.step();
    if (leash.history.at(-1)![3]! - before >= 0.9 * SHOCK) return weeks;
  }
}

/** Moves labels down, or up at the bottom, until they are `gap` apart. */
export function spread(positions: number[], gap: number, bottom: number): number[] {
  const order = positions.map((_, i) => i).sort((a, b) => positions[a]! - positions[b]!);
  const result = [...positions];
  order.forEach((i, n) => {
    if (n) result[i] = Math.max(result[i]!, result[order[n - 1]!]! + gap);
  });
  let limit = bottom;
  for (const i of order.reverse()) {
    result[i] = Math.min(result[i]!, limit);
    limit = result[i]! - gap;
  }
  return result;
}

// Both plots are 270 px tall. The width is free: the SVG stretches and the labels are HTML, so text never shrinks.
const TOP = 22;
const BOTTOM = 248;
const round = (value: number) => Math.round(value * 100) / 100;
const line = (points: number[][]) =>
  'M' + points.map((point) => point.map(round).join(' ')).join('L');
const svg = (width: number, content: string) =>
  `<svg viewBox="0 0 ${width} 270" preserveAspectRatio="none">${content}</svg>`;
/** `x` goes from 0 to 1 over the drawing. */
const label = (kind: string, x: number, y: number, text: string) =>
  `<span class="${kind}" style="--x:${round(x * 100) / 100};top:${round(y)}px">${text}</span>`;

export function drawSeries({ channel, history, shocks, low, high }: Leash): string {
  const last = WEEKS - 1;
  const y = (value: number) =>
    BOTTOM - ((value - low + 0.35) / (high - low + 0.7)) * (BOTTOM - TOP);
  const settle = data.leash.settle[channel - 1]!;
  let shapes = `<path class="axis" d="M0 ${BOTTOM}H${last}"/>`;
  let labels = '';
  for (const week of shocks) {
    shapes += `<path class="mark dashed" d="M${week} ${TOP}V${BOTTOM}"/>`;
    if (week + settle <= last)
      shapes += `<path class="mark" d="M${week} ${BOTTOM - 6}H${week + settle}M${week + settle} ${BOTTOM - 11}V${BOTTOM - 1}"/>`;
  }
  // Newest first; an older label that would touch it is left out. 20 weeks is a label on a 360 px phone.
  let limit = Infinity;
  for (const week of [...shocks].reverse()) {
    if (week > limit - 20) continue;
    labels += label('shock', week / last, 10, 'shock');
    limit = week;
  }
  const settled = shocks.findLast((week) => week + settle <= last);
  if (settled !== undefined)
    labels += label('settled', (settled + settle) / last, 260, `settled · ${settle} wk`);
  METRICS.forEach((name, k) => {
    shapes += `<path class="${name}" d="${line(history.map((row, i) => [i, y(offset(row[k]!, k))]))}"/>`;
  });
  const ends = spread(history.at(-1)!.map(offset).map(y), 14, BOTTOM);
  METRICS.forEach((name, k) => (labels += label(`name ${name}`, 1, ends[k]!, name)));
  return svg(last, shapes) + labels;
}

/** Shares of the forecast error of sessions, stacked from the bottom, 1 to 16 weeks ahead. */
function shares(channel: number) {
  const { sessions, spend, impressions } = data.fevd[channel - 1]!;
  // The last value read off the figure holds up to week 16.
  const fill = (tops: number[]) => Array.from({ length: 16 }, (_, i) => tops[i] ?? tops.at(-1)!);
  const tops = [Array<number>(16).fill(0), ...[sessions, spend, impressions].map(fill)];
  tops.push(Array<number>(16).fill(1));
  return ['sessions', 'spend', 'impressions', 'clicks'].map((name, i) => ({
    name,
    from: tops[i]!,
    to: tops[i + 1]!,
    share: `${Math.round((tops[i + 1]![15]! - tops[i]![15]!) * 100)}%`,
  }));
}

export function drawShares(channel: number): string {
  const y = (value: number) => BOTTOM - value * (BOTTOM - TOP);
  const settle = data.leash.settle[channel - 1]!;
  let shapes = '';
  let labels = '';
  for (const { name, from, to, share } of shares(channel)) {
    const edge = [...to.map((v, i) => [i, y(v)]), ...from.map((v, i) => [i, y(v)]).reverse()];
    shapes += `<path class="${name}" d="${line(edge)}Z"/>`;
    labels += label(`name ${name}`, 1, y((from[15]! + to[15]!) / 2), `${name} ${share}`);
  }
  shapes += `<path class="mark dashed" d="M${settle - 1} ${TOP}V${BOTTOM}"/>`;
  labels += label('settles', (settle - 1) / 15, 10, `settles ~${settle} wk`);
  for (const value of [0, 0.5, 1])
    labels += label('tick-y', 0, y(value), String(value).replace('0.', '.'));
  for (const week of [4, 8, 12, 16]) labels += label('tick-x', (week - 1) / 15, 260, String(week));
  return svg(15, shapes) + labels;
}

export const seriesAlt = (channel: number) =>
  `Illustrative simulation of channel ${channel}. Four campaign metrics drift together. After a spend shock, impressions, clicks and sessions follow with a delay, and the gap closes in about ${data.leash.settle[channel - 1]} weeks.`;

export const sharesAlt = (channel: number) =>
  `Forecast error variance of sessions, channel ${channel}, 1 to 16 weeks ahead. At 16 weeks: ` +
  shares(channel)
    .reverse()
    .map(({ name, share }) =>
      name === 'sessions' ? `sessions themselves ${share}` : `${name} ${share}`,
    )
    .join(', ') +
  `. Settles after about ${data.leash.settle[channel - 1]} weeks.`;

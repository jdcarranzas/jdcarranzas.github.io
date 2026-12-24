import data from '../data/keycloak-e2e.json';
import { label, line, svg } from './plot';

export type Drill = keyof typeof data.drills;
type Series = 'rps' | 'err' | 'p95' | 'up' | 'kc' | 'lb';

export const DRILLS: Record<Drill, string> = {
  replica: 'kill a replica',
  database: 'kill the database',
  saturation: 'saturate',
};
/** Seconds between samples, and where a recording starts: the fault is second 0. */
export const SAMPLE = 15;
export const START = -60;

const slow = data.loginTimes.filter((ms) => ms > data.objective);
export const slowLogins = slow.length;

const { failed, logins } = data.drills.database;
export const STORIES: Record<Drill, string> = {
  replica: `No login failed, but it left a mark: the first ${slowLogins} waited 3 seconds while the load balancer gave up on the dead replica. Then one replica carried everything, well under the ${data.objective} ms objective.`,
  database: `Both replicas stay up, but logins need the database: ${failed} of ${logins} failed. Keycloak and the load balancer both see it.`,
  saturation:
    'More than half of the responses are errors, and Keycloak’s own availability metric stays at zero: those requests never reached it.',
};

/** Recorded seconds per second. The first 8 seconds without a replica go slower: that is when logins wait. */
export const speed = (drill: Drill, t: number) => (drill === 'replica' && t >= 0 && t < 8 ? 4 : 30);

export const position = (drill: Drill, t: number) => (t - START) / (data.drills[drill].end - START);

/** Value of a series at any second, between its two samples. */
export function at(drill: Drill, series: Series, t: number): number {
  const values = data.drills[drill][series];
  const x = Math.min(values.length - 1, Math.max(0, (t - START) / SAMPLE));
  const before = Math.floor(x);
  const from = values[before]!;
  return from + ((values[before + 1] ?? from) - from) * (x - before);
}

export const clock = (t: number) => (t < 0 ? `T−${-t} s` : `T+${t} s`);

/** The numbers under the slider, at a recorded sample. */
export function readings(drill: Drill, sample: number) {
  const p95 = at(drill, 'p95', sample);
  const { alert, alertName } = data.drills[drill];
  return {
    clock: clock(sample),
    failed: `${(at(drill, 'err', sample) * 100).toFixed(0)}%`,
    p95: p95 >= 1000 ? `${(p95 / 1000).toFixed(1)} s` : `${Math.round(p95)} ms`,
    up: `${at(drill, 'up', sample)} / 2`,
    alert: sample >= alert ? alertName : 'none yet',
  };
}

// Curves: two panels, one over the other. Heights are pixels.
const HEIGHT = 350;
const BOTTOM = 324;
type Scale = (value: number) => number;

function panels(drill: Drill) {
  const replica = drill === 'replica';
  const upper = { top: 40, bottom: replica ? 194 : 160 };
  const lower = { top: replica ? 236 : 202, bottom: BOTTOM };
  const linear =
    ({ top, bottom }: typeof upper, max: number): Scale =>
    (value) =>
      bottom - Math.min(1, value / max) * (bottom - top);
  // Logins go from 10 ms to 10 s on a log scale.
  const log: Scale = (ms) => upper.bottom - (Math.log10(ms / 10) / 3) * (upper.bottom - upper.top);
  return {
    upper,
    lower,
    yUpper: replica ? log : linear(upper, 1),
    yLower: linear(lower, replica ? 300 : 180),
  };
}

/** Heights of the points that ride on the playhead, in the order of `drawCurves`. */
export function points(drill: Drill, t: number): number[] {
  const { yUpper, yLower } = panels(drill);
  if (drill === 'replica')
    return [
      yUpper(data.loginTimes[Math.floor(t - START)] ?? data.loginTimes.at(-1)!),
      yLower(at(drill, 'p95', t)),
    ];
  return [yUpper(at(drill, 'err', t)), yLower(at(drill, 'kc', t)), yLower(at(drill, 'lb', t))];
}

/** The whole recording, faint, and over it the part already played: `--p`, from 0 to 1, says how much. */
export function drawCurves(drill: Drill, t: number): string {
  const { heal, end, alert, ...series } = data.drills[drill];
  const { upper, lower, yUpper, yLower } = panels(drill);
  const replica = drill === 'replica';
  const width = end - START;
  const both = (x: number) =>
    `M${x} ${upper.top}V${upper.bottom}M${x} ${lower.top}V${lower.bottom}`;
  const flat = (y: number) => `M0 ${y}H${width}`;
  const path = (kind: string, d: string) => `<path class="${kind}" d="${d}"/>`;
  const curve = (values: number[], y: Scale) =>
    line(values.map((value, i) => [i * SAMPLE, y(value)]));
  // A line of no length with a round cap is a dot that does not stretch.
  const dots = (isSlow: boolean) =>
    data.loginTimes
      .map((ms, i) => (ms > data.objective === isSlow ? `M${i} ${yUpper(ms).toFixed(1)}h.01` : ''))
      .join('');

  const lines = replica
    ? path('login', dots(false)) +
      path('login slow', dots(true)) +
      path('ink', curve(series.p95, yLower))
    : path('area', `${curve(series.err, yUpper)}V${upper.bottom}H0Z`) +
      path('acc', curve(series.err, yUpper)) +
      path('ink', curve(series.kc, yLower)) +
      path('acc', curve(series.lb, yLower));

  const upperTicks: [number, string][] = replica
    ? [
        [10, '10 ms'],
        [100, '100'],
        [1000, '1 s'],
        [10000, '10 s'],
      ]
    : [0, 0.5, 1].map((value) => [value, `${value * 100}%`]);
  const lowerTicks: [number, string][] = replica
    ? [0, 100, 200].map((ms) => [ms, ms ? String(ms) : '0 ms'])
    : [0, 90, 180].map((value) => [value, `${value}×`]);
  const ticks = [
    ...upperTicks.map(([value, text]) => [yUpper(value), text] as const),
    ...lowerTicks.map(([value, text]) => [yLower(value), text] as const),
  ];

  const x = (second: number) => position(drill, second);
  const limits = replica ? [yUpper(data.objective), yLower(data.objective)] : [yLower(14.4)];
  const under =
    [upper, lower]
      .map(({ top, bottom }) =>
        path('fault', `M${-START} ${top}H${heal - START}V${bottom}H${-START}Z`),
      )
      .join('') +
    ticks.map(([y]) => path('axis', flat(y))).join('') +
    limits.map((y) => path(`limit ${replica ? 'ink' : ''}`, flat(y))).join('') +
    path('event', both(-START)) +
    path('event', both(heal - START)) +
    path('event acc', both(alert - START));

  let labels = ticks.map(([y, text]) => label('tick-y', 0, y, text)).join('');
  for (let second = 0; second <= end - 30; second += 120)
    labels += label('tick-x', x(second), HEIGHT - 10, `${second / 60} min`);
  // Their heights are in the styles: on a narrow plot they take two rows.
  const event = (kind: string, second: number, text: string) =>
    `<span class="event ${kind}" style="--x:${x(second).toFixed(4)}">${text}</span>`;
  labels +=
    event('', 0, drill === 'saturation' ? 'overload' : 'kill') +
    event('alert', alert, `alert +${alert} s`) +
    event('', heal, 'recover');
  if (replica) {
    labels +=
      label('caption', 0, 7, 'response time of each login, log scale') +
      label('caption', 0, lower.top - 20, 'p95 inside Keycloak, linear scale') +
      limits.map((y) => label('objective', 1, y - 9, `${data.objective} ms objective`)).join('') +
      label('waited', x(6), yUpper(Math.min(...slow)), `${slowLogins} waited 3 s`);
  } else {
    labels +=
      label('caption', 0, 7, 'failed responses at the load balancer') +
      '<span class="caption burn" style="--x:0">error budget burn rate, 5 min window</span>' +
      '<span class="legend"><b class="acc">seen by the balancer</b><b>seen by Keycloak</b></span>' +
      label('threshold', 0, limits[0]! - 9, '14.4× alerts');
  }

  const kinds = replica ? ['acc', 'ink'] : ['acc', 'ink', 'acc'];
  const riders = points(drill, t)
    .map((y, i) => `<i class="point ${kinds[i]}" style="top:${y}px"></i>`)
    .join('');
  const head = [upper, lower]
    .map(({ top, bottom }) => `<i class="head" style="top:${top}px;height:${bottom - top}px"></i>`)
    .join('');
  return (
    svg(width, HEIGHT, `${under}<g class="ghost">${lines}</g>`) +
    `<div class="played">${svg(width, HEIGHT, lines)}</div>${labels}${head}${riders}`
  );
}

export function curvesAlt(drill: Drill): string {
  const { err, kc, lb, p95, alert } = data.drills[drill];
  if (drill === 'replica')
    return `Recorded drill, one replica killed. ${slowLogins} logins took about 3 seconds right after the kill; the rest stayed under 75 milliseconds. The p95 inside Keycloak stayed between ${Math.min(...p95)} and ${Math.max(...p95)} milliseconds, against an objective of ${data.objective}.`;
  const peak = (values: number[]) => Math.round(Math.max(...values));
  return `Recorded drill, ${drill}. Failed responses peak at ${peak(err.map((v) => v * 100))}%. The burn rate peaks at ${peak(lb)} times the budget at the load balancer and ${peak(kc)} in Keycloak’s own metric. First alert after ${alert} seconds.`;
}

// Topology. Across, percentages of the width; down, pixels.
const USERS = [50, 14] as const;
const BALANCER = [50, 88] as const;
const REPLICAS = [
  [20, 196],
  [80, 196],
] as const;
const DATABASE = [50, 304] as const;

/** What is broken at a second. It changes a few times per recording. */
export function fault(drill: Drill, t: number): 'none' | 'waiting' | Drill {
  if (t < 0 || t >= data.drills[drill].heal) return 'none';
  return drill === 'replica' && t < 7 ? 'waiting' : drill;
}

export function drawTopology(state: ReturnType<typeof fault>): string {
  const replicaDown = state === 'replica' || state === 'waiting';
  const databaseDown = state === 'database';
  const saturated = state === 'saturation';
  const edge = ([x, y]: readonly number[], [x2, y2]: readonly number[], off = false) =>
    `<path class="${off ? 'off' : ''}" d="M${x} ${y}L${x2} ${y2}"/>`;
  const box = ([x, y]: readonly number[], name: string, status: string, kind = '') =>
    `<div class="node ${kind}" style="left:${x}%;top:${y}px"><b>${name}</b>${status}</div>`;
  const [first, second] = REPLICAS;
  const strain = saturated ? 'warn' : '';
  return (
    svg(
      100,
      HEIGHT,
      edge([50, 22], BALANCER) +
        edge(BALANCER, first) +
        edge(BALANCER, second, replicaDown) +
        edge(first, DATABASE, databaseDown) +
        edge(second, DATABASE, databaseDown || replicaDown),
    ) +
    '<div class="users">applications and users</div>' +
    box(
      BALANCER,
      'HAProxy',
      saturated ? 'returns 5xx' : state === 'waiting' ? 'retrying · 3 s' : 'load balancer',
      state === 'waiting' ? 'warn' : strain,
    ) +
    box(first, 'Keycloak 1', saturated ? '0.15 CPU' : 'up', strain) +
    box(
      second,
      'Keycloak 2',
      replicaDown ? '✕ down' : saturated ? '0.15 CPU' : 'up',
      replicaDown ? 'down' : strain,
    ) +
    box(DATABASE, 'PostgreSQL', databaseDown ? '✕ down' : 'up', databaseDown ? 'down' : '')
  );
}

export function topologyAlt(drill: Drill): string {
  const cut = {
    replica: 'replica 2 killed',
    database: 'database stopped',
    saturation: '0.15 CPU each, 60 req/s',
  }[drill];
  return `HAProxy in front of two Keycloak replicas that share one PostgreSQL database. In this drill: ${cut}.`;
}

/** Requests that travel through the topology. Illustrative: only how many there are, and how many fail, follows the recording. */
export class Requests {
  private items: { replica: 0 | 1; at: number; stop: number; bad: boolean; ended: number }[] = [];
  private due = 0;
  private turn: 0 | 1 = 0;

  constructor(private random = Math.random) {}

  clear() {
    this.items = [];
  }

  step(drill: Drill, t: number, seconds: number) {
    const state = fault(drill, t);
    this.due += seconds * 5 * Math.sqrt(at(drill, 'rps', t) / 6.5);
    for (; this.due >= 1; this.due--) {
      this.turn = this.turn ? 0 : 1;
      const bad = drill !== 'replica' && this.random() < at(drill, 'err', t);
      // Saturated, they die at the balancer; without a database, at the replica or on their way to it.
      const stop = bad ? (drill === 'database' ? 3 : 1) : state === 'database' ? 2 : 3;
      const replica = state === 'replica' || state === 'waiting' ? 0 : this.turn;
      this.items.push({ replica, at: 0, stop, bad, ended: 0 });
    }
    for (const item of this.items)
      if (item.at < item.stop) item.at = Math.min(item.stop, item.at + seconds * 1.5);
      else item.ended += seconds;
    this.items = this.items.filter(({ ended }) => ended < 0.45);
  }

  /** A dot on its way, or a cross that fades beside the piece where the request failed. */
  draw(): string {
    return this.items
      .map(({ replica, at: progress, bad, ended }) => {
        const way = [USERS, BALANCER, REPLICAS[replica], DATABASE];
        const leg = Math.min(2, Math.floor(progress));
        const [from, to] = [way[leg]!, way[leg + 1]!];
        const x = from[0] + (to[0] - from[0]) * (progress - leg);
        const y = from[1] + (to[1] - from[1]) * (progress - leg);
        if (!ended) return `<i style="left:${x.toFixed(2)}%;top:${y.toFixed(1)}px"></i>`;
        if (!bad) return '';
        const gone = ended / 0.45;
        return `<b style="left:calc(${x}% + ${replica ? 1 : -1}*(var(--half) + ${(10 + gone * 12).toFixed(1)}px));top:${(y - gone * 6).toFixed(1)}px;opacity:${(1 - gone).toFixed(2)}">✕</b>`;
      })
      .join('');
  }
}

/** The toy of each project in miniature: how much each dot of a grid of N × N grows, from 0 to 1, at a time in seconds. */
export const N = 31;
type Point = readonly [number, number];

const goal = new Float32Array(N * N);
function put(x: number, y: number, v: number) {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && y >= 0 && x < N && y < N) goal[y * N + x] = Math.max(goal[y * N + x]!, v);
}
function box(x: number, y: number, w: number, h: number, v: number) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) put(Math.round(x) + i, Math.round(y) + j, v);
}
const between = ([a, b]: Point, [c, d]: Point, p: number): Point => [
  a + (c - a) * p,
  b + (d - b) * p,
];
function line(from: Point, to: Point, v: number) {
  const n = Math.ceil(Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])));
  for (let i = 0; i <= n; i++) put(...between(from, to, i / n), v);
}
const ease = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

/** Eight rules: windows, in years, that open and close as the child grows. */
const RULES: Point[] = [
  [0, 0.1],
  [0, 0.3],
  [0, 5],
  [7, 7],
  [14, 14],
  [16, 17],
  [18, 18],
  [18, 18],
];
function rules(t: number) {
  const age = Math.min(19, ((t % 9) / 7.5) * 19);
  const at = (years: number) => 5 + years * 1.1;
  RULES.forEach(([from, to], i) => {
    const x = Math.round(at(from));
    const w = Math.max(2, Math.round(at(to)) - x + 1);
    box(x, 7 + i * 2, w, 1, age < from ? 0.4 : age <= to + 1 ? 1 : 0.65);
  });
  box(at(age), 4, 1, 22, 0.9);
}

/** Triage inbox: ten reports, filed by the agent and then by plain rules. [lane, place in the lane] */
const AGENT: Point[] = [
  [0, 0],
  [2, 0],
  [2, 1],
  [3, 0],
  [1, 0],
  [0, 1],
  [3, 1],
  [0, 2],
  [0, 3],
  [1, 1],
];
const PLAIN: Point[] = [
  [0, 0],
  [2, 0],
  [2, 1],
  [3, 0],
  [1, 0],
  [3, 1],
  [3, 2],
  [3, 3],
  [3, 4],
  [3, 5],
];
function triage(t: number) {
  const s = t % 8;
  for (let lane = 0; lane < 4; lane++) box(4, 9 + lane * 5, 23, 1, 0.3);
  AGENT.forEach((from, i) => {
    const p = ease((s - 2.6 - i * 0.05) / 0.8) - ease((s - 6.6 - i * 0.05) / 0.8);
    const [lane, place] = between(from, PLAIN[i]!, p);
    box(4 + place * 4, 5 + lane * 5, 3, 3, 1);
  });
}

/** Filter cutoff: thirty headlines by score, from 10 down to 1. */
const SCORES = [1, 2, 10, 2, 0, 0, 0, 0, 3, 12];
function cutoff(t: number) {
  const cut = Math.max(6, Math.round(6 + 3 * Math.sin(t * 0.7)));
  SCORES.forEach((n, i) => {
    for (let k = 0; k < n; k++) put(7 + Math.round(k * 1.45), 5 + i * 2, 10 - i >= cut ? 1 : 0.4);
  });
  box(2, 6 + (10 - Math.round(6 + 3 * Math.sin(t * 0.7))) * 2, 27, 1, 0.85);
}

/** Break it: one replica dies and the other carries the logins. */
const TOP: Point = [15, 5];
const LEFT: Point = [7, 15];
const RIGHT: Point = [23, 15];
const BASE: Point = [15, 25];
const isDown = (t: number) => {
  const s = ((t % 10) + 10) % 10;
  return s > 3.5 && s < 7.5;
};
function replicas(t: number) {
  const down = isDown(t);
  line(TOP, LEFT, 0.3);
  line(LEFT, BASE, 0.3);
  if (!down) {
    line(TOP, RIGHT, 0.3);
    line(RIGHT, BASE, 0.3);
  }
  for (const [x, y] of down ? [TOP, LEFT, BASE] : [TOP, LEFT, RIGHT, BASE])
    box(x - 2, y - 1, 5, 3, 0.8);
  if (down) {
    line([21, 13], [25, 17], 0.8);
    line([25, 13], [21, 17], 0.8);
  }
  for (let k = 0; k < 6; k++) {
    const run = t * 0.55 + k / 6;
    const id = Math.floor(run);
    const p = (run - id) * 2;
    // A login keeps the way it took when it left.
    const via = (id + k) % 2 && !isDown((id - k / 6) / 0.55) && !down ? RIGHT : LEFT;
    const [x, y] = p < 1 ? between(TOP, via, p) : between(via, BASE, p - 1);
    box(x - 0.5, y - 0.5, 2, 2, 1);
  }
}

/** Journey network: ten pages, and sessions that hop between them. The last page is the goal. */
const PAGES = (
  [
    [0.5, 0.03],
    [0.16, 0.19],
    [0.84, 0.19],
    [0.16, 0.37],
    [0.84, 0.37],
    [0.5, 0.5],
    [0.5, 0.64],
    [0.16, 0.76],
    [0.78, 0.85],
    [0.42, 0.96],
  ] satisfies Point[]
).map(([x, y]): Point => [4 + x * 22, 3 + y * 24]);
const GOAL = 9;
const LINKS: Point[] = [
  [0, 1],
  [0, 2],
  [0, 5],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 5],
  [5, 6],
  [6, 7],
  [6, 8],
  [7, 8],
  [8, 9],
];
const TRIPS = [
  [0, 1, 3, 5, 6, 8, 9],
  [2, 4, 5, 6],
  [0, 5, 6, 7, 8, 9],
  [1, 3, 5],
  [0, 2, 4, 5, 6, 7],
  [1, 3, 5, 4, 2],
];
function network(t: number) {
  for (const [a, b] of LINKS) line(PAGES[a]!, PAGES[b]!, 0.25);
  PAGES.forEach(([x, y], i) =>
    i === GOAL ? box(x - 1, y - 1, 3, 3, 0.85) : box(x - 0.5, y - 0.5, 2, 2, 0.7),
  );
  TRIPS.forEach((trip, k) => {
    const s = (t * 1.3 + k * 2.3) % 8;
    const i = Math.floor(s);
    if (i < trip.length - 1) {
      const [x, y] = between(PAGES[trip[i]!]!, PAGES[trip[i + 1]!]!, ease(s - i));
      box(x - 0.5, y - 0.5, 2, 2, 1);
    } else if (trip.at(-1) === GOAL && s < trip.length)
      box(PAGES[GOAL]![0] - 2, PAGES[GOAL]![1] - 2, 5, 5, 1);
  });
}

/** Equilibrium leash: a shock in spend, and three metrics that catch up. */
function leash(t: number) {
  for (let i = 0; i < 4; i++) {
    const v = i === 3 ? 1 : 0.8 - i * 0.12;
    let last: number | null = null;
    for (let x = 0; x < N; x++) {
      const u = t * 5 + x;
      const since = u % 46;
      const shock = (1 - Math.exp(-since / (0.2 + i * 2.6))) * Math.exp(-since / 15);
      const y = Math.round(9 + i * 5 + 1.2 * Math.sin(u * 0.137) - 5 * shock);
      put(x, y, v);
      if (last !== null)
        for (let j = Math.min(last, y) + 1; j < Math.max(last, y); j++) put(x, j, v);
      last = y;
    }
  }
}

/** By project. Earlier work has no toy: its panel keeps the plain dots. */
export const MINIS: Record<string, (t: number) => void> = {
  'siembra-futuro': rules,
  incidentops: triage,
  'ai-news-agent': cutoff,
  'keycloak-e2e': replicas,
  'journey-analytics': network,
  'bayesian-cointegrated-panels': leash,
};

/** The same array every time, written again. */
export function drawMini(id: string | undefined, t: number) {
  goal.fill(0);
  if (id && Object.hasOwn(MINIS, id)) MINIS[id]!(t);
  return goal;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** Where the toy goes: right under the text (`under`, from the top of the panel) and clear of the box that covers part of the panel. */
export function zoneOf(panel: Box, under: number, cover?: Box) {
  const width = panel.right - panel.left;
  let from = 0;
  let to = width;
  let end = panel.bottom - panel.top;
  if (cover) {
    const w = Math.min(panel.right, cover.right) - Math.max(panel.left, cover.left);
    const h = Math.min(panel.bottom, cover.bottom) - Math.max(panel.top, cover.top);
    if (w > 0 && h > 0) {
      // Beside the other box or above it, whichever leaves the toy bigger.
      if (Math.min(width - w, end - under) <= Math.min(width, end - h - under)) end -= h;
      else if (cover.left <= panel.left) from = w;
      else to -= w;
    }
  }
  return { x: from, y: under, width: Math.max(60, to - from), height: Math.max(60, end - under) };
}

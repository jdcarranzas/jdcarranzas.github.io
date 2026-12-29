/** The narrow drawing of the loop: the same six stations on an eight that stands up, one ribbon each. */
import { lengths } from '../data/loop.json';
import type { Flow } from './flow';

export const WIDTH = 200;
export const HEIGHT = 410;
/** Half of the width of the ribbon, and its height. */
const HALF = 22;
const WALL = 10;
const STEPS = 60;

type Point = readonly [number, number];
/** The middle of the ribbon, sampled: x, y and the length up to there. */
const ring: [number, number, number][] = [];
{
  const bend = (a: number, b: number, c: number, d: number, p: number) =>
    a * (1 - p) ** 3 + 3 * b * p * (1 - p) ** 2 + 3 * c * p * p * (1 - p) + d * p ** 3;
  const arc = (y: number, side: 1 | -1) => (p: number) =>
    [100 - 70 * Math.cos(Math.PI * p), y + side * 70 * Math.sin(Math.PI * p)] as const;
  const cross = (from: number, to: number) => (p: number) => {
    const third = from + (to - from) * 0.325;
    return [bend(170, 170, 30, 30, p), bend(from, third, from + to - third, to, p)] as const;
  };
  const add = ([x, y]: Point) => {
    const last = ring.at(-1);
    ring.push([x, y, last ? last[2] + Math.hypot(x - last[0], y - last[1]) : 0]);
  };
  add([30, 100]);
  for (const piece of [arc(100, -1), cross(100, 300), arc(300, 1), cross(300, 100)])
    for (let i = 1; i <= STEPS; i++) add(piece(i / STEPS));
}
export const LENGTH = ring.at(-1)![2];
/** Where each station begins, and where the last one ends. */
export const JOINTS = [
  -40,
  110,
  260,
  LENGTH / 2 - 40,
  LENGTH / 2 + 110,
  LENGTH / 2 + 260,
  LENGTH - 40,
];
/** Middle of the builder, where a rejected change comes back to. */
const HOME = (JOINTS[1]! + JOINTS[2]!) / 2;

/** Point of the middle of the ribbon, and its direction. */
function at(length: number) {
  const d = ((length % LENGTH) + LENGTH) % LENGTH;
  const i = Math.max(
    1,
    ring.findIndex(([, , end]) => end >= d),
  );
  const [[ax, ay, from], [bx, by, to]] = [ring[i - 1]!, ring[i]!];
  const long = to - from;
  const [dx, dy] = [(bx - ax) / long, (by - ay) / long];
  return { x: ax + dx * (d - from), y: ay + dy * (d - from), dx, dy };
}

/** Where the change is. `under`: on the ribbon that goes below the other one. */
export function spotOf(flow: Flow) {
  let d: number;
  if (flow.returning === null) {
    const station = Math.min(JOINTS.length - 2, Math.floor(flow.at));
    d = JOINTS[station]! + (JOINTS[station + 1]! - JOINTS[station]!) * (flow.at - station);
  } else {
    const tip = JOINTS[flow.stop + 1]!;
    d = tip + (LENGTH + HOME - tip) * flow.returning;
  }
  const { x, y } = at(d);
  return { x, y, under: d > JOINTS[5]! && d < JOINTS[6]! };
}

/** The whole drawing, for the build. */
export function draw() {
  const path = (points: Point[]) =>
    `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  const steps = (from: number, to: number) =>
    Array.from({ length: 31 }, (_, i) => from + ((to - from) * i) / 30);
  const beside = (d: number, far: number): Point => {
    const { x, y, dx, dy } = at(d);
    return [x - dy * far, y + dx * far];
  };
  const middle = (from: number, to: number) => path(steps(from, to).map((d) => beside(d, 0)));
  /** An arrow, with the shape of the next one cut out of its tail. */
  const outline = (station: number) => {
    const [from, to] = [JOINTS[station]! + 1.5, JOINTS[station + 1]! - 1.5];
    const all = steps(from, to);
    return `${path([
      ...all.map((d) => beside(d, -HALF)),
      beside(to + 10, 0),
      ...all.reverse().map((d) => beside(d, HALF)),
      beside(from + 10, 0),
    ])}Z`;
  };
  const down = `transform="translate(0 ${WALL})"`;
  const piece = (station: number, wall: boolean) =>
    `<g${wall ? ` ${down}` : ''}><path class="${wall ? 'wall' : 'top'}" data-station="${station}" d="${outline(station)}"/>` +
    `<g clip-path="url(#ring-${station})"><path class="sweep${wall ? ' side' : ''}" data-station="${station}" pathLength="${lengths[station]}" d="${middle(JOINTS[station]! - 1, JOINTS[station + 1]! + 11)}"/></g></g>`;
  /** From a ribbon that its name cannot touch, to the side of its name. */
  const pin = (d: number, side: number) => {
    const { x, y } = at(d);
    return `<path class="lead-line" d="M${x} ${y}H${side}"/><circle class="pin" cx="${x}" cy="${y}" r="4"/>`;
  };
  // The harness goes over the crossing: it is drawn last, with a gap around it.
  const HARNESS = 2;
  const under = lengths.map((_, station) => station).filter((station) => station !== HARNESS);
  const gap = middle(JOINTS[HARNESS]! + 30, JOINTS[HARNESS + 1]! - 30);
  return [
    `<defs>${lengths.map((_, i) => `<clipPath id="ring-${i}"><path d="${outline(i)}"/></clipPath>`).join('')}</defs>`,
    ...under.map((station) => piece(station, true)),
    ...under.map((station) => piece(station, false)),
    `<path class="gap" d="${gap}"/><path class="gap" ${down} d="${gap}"/>`,
    piece(HARNESS, true),
    piece(HARNESS, false),
    pin(318, 168),
    pin(LENGTH - 100, 32),
    '<circle class="traveller" r="9"/>',
  ].join('');
}

/** A change that goes through the six stations of How I work with AI, until one of them stops it. */
import { cases, stations } from '../data/how-i-work.json';
import loop from '../data/loop.json';

export { cases, stations };
export const LAST = stations.length - 1;
/** Station that stops a case. One more than the last: it was merged. */
export const stopOf = (one: number) => {
  const { stopsAt } = cases[one]!;
  return stopsAt === null ? stations.length : stations.findIndex(({ name }) => name === stopsAt);
};
/** Why a change never got to a station. */
export const missedAt = (one: number, station: number) =>
  `This change never reaches ${stations[station]!.who}. ${cases[one]!.missed}`;
/** Every pair of a case and a station that it does not reach. */
export const misses = cases.flatMap((_, one) =>
  stations.flatMap((_, station) => (station > stopOf(one) ? [{ one, station }] : [])),
);

const BUILDER = 1;
const { lengths, tips, home } = loop;
/** Way back to the builder, always forward around the loop, from the station that stopped it. */
const wayBack = (station: number) => (home - tips[station]! + 480) % 240;
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2);

export type State = 'again' | 'halt' | 'good' | 'here' | 'seen' | 'missed' | '';

export class Flow {
  one = 0;
  /** From 0 to 6: whole part, stations already full; the rest, how much of the next one is. */
  at = 0;
  /** It stopped or it was merged, and the text tells the whole story. */
  done = true;
  /** From 0 to 1, on its way back to the builder. */
  returning: number | null = null;
  back = false;
  /** Station that somebody opened. */
  open: number | null = null;
  playing = false;
  private motion: {
    ms: number;
    spent: number;
    move: (eased: number) => void;
    /** Somebody asked for it: it goes on even if the rest is paused. */
    asked: boolean;
    land: () => void;
  } | null = null;

  /** `still`: with reduced motion everything goes straight to its end. */
  constructor(private still = false) {
    this.at = this.end + 1;
  }

  get stop() {
    return stopOf(this.one);
  }
  /** Last station it reaches. */
  get end() {
    return Math.min(LAST, this.stop);
  }
  /** Station where it is, and how full. */
  get station() {
    return Math.max(0, Math.ceil(this.at - 1e-6) - 1);
  }
  get moves() {
    return this.motion !== null && (this.playing || this.motion.asked);
  }
  /** Milliseconds until `next`, when nothing moves. */
  get wait() {
    if (!this.done) return this.station === this.end ? 1400 : 2600;
    return this.back ? 3500 : 7000;
  }
  /** Station whose text is on view. */
  get shown() {
    return this.open ?? this.station;
  }

  private go(ms: number, move: (eased: number) => void, land = () => {}, asked = false) {
    this.motion = { ms: this.still ? 0 : ms, spent: 0, move, land, asked };
    if (this.still) this.step(0);
  }
  /** Moves on. */
  step(ms: number) {
    const { motion } = this;
    if (!motion || !this.moves) return;
    motion.spent += ms;
    const p = motion.ms ? Math.min(1, motion.spent / motion.ms) : 1;
    motion.move(ease(p));
    if (p < 1) return;
    this.motion = null;
    motion.land();
  }

  /** Sends a case from the start. */
  send(one: number) {
    Object.assign(this, { one, done: false, back: false, returning: null, open: null });
    this.motion = null;
    this.playing = !this.still;
    if (this.still) Object.assign(this, { at: this.end + 1, done: true });
    else this.enter(0);
  }
  private enter(station: number) {
    this.at = station;
    this.go(500 + lengths[station]! * 1.6, (eased) => (this.at = station + eased));
  }
  next() {
    if (!this.done && this.station < this.end) this.enter(this.station + 1);
    else if (!this.done) this.done = true;
    else if (this.stop <= LAST && !this.back) {
      this.returning = 0;
      this.go(
        900 + wayBack(this.stop) * 11,
        (eased) => (this.returning = eased),
        () => Object.assign(this, { returning: null, back: true }),
      );
    } else this.send((this.one + 1) % cases.length);
  }

  pause() {
    this.playing = false;
  }
  play() {
    this.playing = true;
    this.open = null;
    if (!this.motion) this.next();
  }

  /** Opens a station. If the change can be there, it goes back or forward to it; if not, nothing moves. */
  visit(station: number) {
    this.playing = false;
    this.open = station;
    const there = this.at === station + 1 && this.returning === null && !this.back;
    if (station > this.end || there) return;
    const from = this.at;
    const way = station + 1 - from;
    Object.assign(this, { done: false, back: false, returning: null });
    this.go(
      350 + 280 * Math.abs(way),
      (eased) => (this.at = from + way * eased),
      () => {},
      true,
    );
  }
  close() {
    this.open = null;
  }

  /** How a station looks. */
  stateOf(station: number): State {
    if (this.back && station === BUILDER) return 'again';
    if (station > this.end) return this.done || this.open === station ? 'missed' : '';
    if (this.done && station === this.stop) return 'halt';
    if (this.done && this.stop > LAST && station === LAST) return 'good';
    if (!this.done && station === this.station) return 'here';
    return station < this.station ? 'seen' : '';
  }
}

/** How much of each station is painted, in the units of its stroke. */
export const topPaint = (flow: Flow, station: number) =>
  Math.max(0, Math.min(1, flow.at - station)) * lengths[station]!;

/** Each piece of the walls is painted while the change goes by it. */
export function wallPaint(flow: Flow, wall: number) {
  const { station, from, to, widths } = loop.walls[wall]!;
  const along = Math.max(0, Math.min(1, (topPaint(flow, station) - from) / (to - from)));
  const at = along * (widths.length - 1);
  const low = Math.min(widths.length - 2, Math.floor(at));
  return widths[low]! + (widths[low + 1]! - widths[low]!) * (at - low);
}

/** Where the change is on its way back, and if that part goes under the bridge. */
export function returnSpot(flow: Flow) {
  if (flow.returning === null) return null;
  const at = (tips[flow.stop]! + wayBack(flow.stop) * flow.returning) % 240;
  const low = Math.floor(at);
  const [a, b] = [loop.path[low]!, loop.path[(low + 1) % 240]!];
  const between = (i: 0 | 1) => a[i]! + (b[i]! - a[i]!) * (at - low);
  return { x: between(0), y: between(1), under: (at + 14) % 240 < 28 };
}

/** The narrow drawing: a line down the screen, and the way back beside it. */
export const ROW = 44;
const TRUNK = 14;
const SIDE = 38;
export const rowOf = (at: number) => ROW * (Math.max(0, at) + 0.5);
export const trunk = (to: number) => `M${TRUNK} ${rowOf(0)}V${rowOf(to)}`;
export function returnPath(stop: number) {
  const [from, to] = [rowOf(stop), rowOf(BUILDER)];
  return `M${TRUNK} ${from}Q${SIDE} ${from} ${SIDE} ${from - 20}V${to + 20}Q${SIDE} ${to} ${TRUNK} ${to}`;
}

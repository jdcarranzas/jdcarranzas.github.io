/** The narrow drawing of the map: one line down the screen, with a branch for each question to another piece. */
import { pieceOf, scenarioOf, type Choice, type SystemMap } from './system-map';

export const HEIGHT = 396;
/** Distance from the left to the line and to the end of a branch. */
const TRUNK = 14;
const BRANCH = 46;

export interface Leg {
  d: string;
  /** Station where it ends. */
  to?: number;
  /** The dot comes back by the same way. */
  back?: boolean;
  /** Drawn, but nothing goes through it. */
  off?: boolean;
}

/** Choice of a request with everything working. */
export const plain = ({ rows, start }: SystemMap, choice: Choice): Choice => ({
  ...start,
  [rows[0]!.key]: choice[rows[0]!.key]!,
});

/** What a button of the narrow drawing leaves chosen. */
export const press = (map: SystemMap, choice: Choice, key: string, value: string): Choice => ({
  ...plain(map, choice),
  ...map.rows.find((row) => row.key === key)!.options.find((option) => option.value === value)!.set,
  [key]: value,
});

/** Everything that can go wrong, and the piece where it does. */
export const faultsOf = ({ rows }: SystemMap) =>
  rows
    .slice(1)
    .flatMap(({ key, label, options }) =>
      options.flatMap(({ at, ...option }) => (at ? [{ ...option, at, key, label }] : [])),
    );

/** What the narrow drawing shows in each scenario. */
export function linePaths(map: SystemMap) {
  const faults = faultsOf(map);
  const [requests] = map.rows;
  return map.scenarios.map(({ route, story, stations }, scenario) => {
    const leadsHere = (choice: Choice) => scenarioOf(map, choice) === scenario;
    const fault = faults.find(({ key, value }) => leadsHere(press(map, map.start, key, value)));
    const request = requests!.options.find(({ value }) =>
      leadsHere({ ...map.start, [requests!.key]: value }),
    )?.value;
    // Without a fault, the first one of each piece that happens in this request. With one, only how to fix it.
    const buttons = new Map<string, { key: string; value: string; fixes: boolean }>();
    if (fault) buttons.set(fault.at, { key: fault.key, value: map.start[fault.key]!, fixes: true });
    else
      for (const { at, key, value, set } of faults)
        if (!buttons.has(at) && (set?.[requests!.key] ?? request) === request)
          buttons.set(at, { key, value, fixes: false });

    const gap = Math.min(62, HEIGHT / stations.length);
    const top = (HEIGHT - gap * stations.length) / 2;
    const stops = stations.map((station, i) => {
      const {
        piece,
        detail,
        branch = false,
      } = typeof station === 'string' ? { piece: station } : station;
      const pieces = [piece].flat().map((id) => {
        const { name, short } = map.pieces.find((one) => one.id === id)!;
        return { id, name: short?.name ?? name };
      });
      const [first] = pieces;
      const own = map.pieces.find(({ id }) => id === first!.id)!;
      const button = buttons.get(first!.id);
      buttons.delete(first!.id);
      const visited = route.some((step) => pieceOf(map, step) === first!.id);
      return {
        pieces,
        detail: pieces.length > 1 ? null : (detail ?? own.short?.detail ?? own.detail),
        branch,
        state: fault?.at !== first!.id ? null : visited ? ('bad' as const) : ('skip' as const),
        button,
        y: gap * (i + 0.5) + top,
      };
    });

    const legs: Leg[] = [];
    let from = stops[0]!.y;
    stops.slice(1).forEach(({ y, branch, state }, i) => {
      if (!branch) {
        legs.push({ d: `M${TRUNK} ${from}V${y}`, to: i + 1 });
        from = y;
        return;
      }
      const fork = y - 20;
      const off = state === 'skip';
      if (!off) legs.push({ d: `M${TRUNK} ${from}V${fork}` });
      legs.push({
        d: `M${TRUNK} ${fork}Q${TRUNK} ${y} ${BRANCH} ${y}`,
        to: i + 1,
        back: true,
        off,
      });
      if (!off) from = fork;
    });

    const used = stops.flatMap(({ pieces }) => pieces.map(({ id }) => id));
    return {
      story,
      stops,
      legs,
      /** When its piece can fail in several ways, all of them. */
      cases: fault ? faults.filter(({ at }) => at === fault.at) : [],
      fault: fault?.value,
      others: map.pieces.filter(({ id }) => !used.includes(id)),
    };
  });
}

const SPEED = 210;

/** The dot along the legs of a line. It stops at each station, and at the end before `done`. */
export class Ride {
  leg = 0;
  /** From 0 to 1 within the leg, and from 1 to 2 on the way back. */
  private along = 0;
  private waiting = 0.5;
  private rest = 2.2;

  constructor(private legs: { to?: number | undefined; back?: boolean; length: number }[]) {}

  get done() {
    return this.rest <= 0;
  }
  /** Where the dot is, from 0 to 1 within its leg. */
  get at() {
    const last = this.legs.at(-1);
    if (this.leg >= this.legs.length) return last?.back ? 0 : 1;
    return this.along > 1 ? 2 - this.along : this.along;
  }
  /** Part of a leg already travelled: it stays painted. */
  painted(leg: number) {
    return leg < this.leg ? 1 : leg > this.leg ? 0 : Math.min(1, this.along);
  }

  /** Moves on and returns the station it reached. */
  step(seconds: number): number | undefined {
    if (this.waiting > 0) {
      this.waiting -= seconds;
      return;
    }
    const leg = this.legs[this.leg];
    if (!leg) {
      this.rest -= seconds;
      return;
    }
    const before = this.along;
    this.along += (seconds * SPEED) / leg.length;
    const arrives = before < 1 && this.along >= 1;
    if (arrives && leg.to !== undefined) this.waiting = 0.42;
    if (arrives && leg.back) this.along = 1;
    else if (this.along >= (leg.back ? 2 : 1)) {
      this.leg++;
      this.along = 0;
    }
    return arrives ? leg.to : undefined;
  }
}

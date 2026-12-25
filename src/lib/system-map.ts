/** A system as a map that can be used: pieces, the requests that cross it and what breaks. All of it is data. */
type Point = readonly [x: number, y: number];
/** One value per row of buttons. */
export type Choice = Record<string, string>;

export interface SystemMap {
  pieces: {
    id: string;
    name: string;
    detail: string | null;
    /** Left, top, width and height on the wide drawing, of 664 × 404 px. */
    box: number[];
    /** On the narrow drawing, when the name or the detail are too long or missing. */
    short?: { name?: string; detail?: string };
    why: { title: string; text: string; instead: string; price: string; source: string };
  }[];
  /** Corners of the wide drawing. With `piece`, another door of that piece. */
  points: Record<string, { at: number[]; piece?: string }>;
  frames: { box: number[]; dashed?: boolean }[];
  lines: number[][];
  notes: { box: number[]; text: string; about?: string }[];
  rows: {
    key: string;
    label?: string;
    /** `set`: what else a button changes. `at`: the piece where it goes wrong. `breaks`: a piece out of service while it is chosen. */
    options: {
      value: string;
      name: string;
      set?: Choice;
      at?: string;
      breaks?: { piece: string; detail: string };
    }[];
  }[];
  start: Choice;
  /** What it sends by itself while nobody touches it. */
  cycle: Choice[];
  /** Piece whose reason is open at first, on the wide drawing. */
  opened: string;
  hints: { cycling: string; held: string };
  /** The first one whose `when` matches the choice. `hold`: seconds that the request waits in a piece. */
  scenarios: {
    when: Choice;
    route: string[];
    hold?: Record<string, number>;
    stations: Station[];
    story: string;
  }[];
}
/** Stop of the narrow drawing: a piece as it is, or with its own detail, or several in one. `branch`: a question to it, and back. */
export type Station = string | { piece: string | string[]; detail?: string; branch?: boolean };

export function scenarioOf({ scenarios }: Pick<SystemMap, 'scenarios'>, choice: Choice): number {
  return scenarios.findIndex(({ when }) =>
    Object.entries(when).every(([key, value]) => choice[key] === value),
  );
}

/** Pieces out of service, with what they say. */
export const brokenBy = ({ rows }: Pick<SystemMap, 'rows'>, choice: Choice) =>
  new Map(
    rows
      .flatMap(({ key, options }) => options.filter(({ value }) => value === choice[key]))
      .flatMap(({ breaks }) => (breaks ? [[breaks.piece, breaks.detail] as const] : [])),
  );

type Drawing = Pick<SystemMap, 'pieces' | 'points'>;

/** Piece of a step of a route, or undefined in a corner. */
export const pieceOf = ({ pieces, points }: Drawing, step: string) =>
  points[step]?.piece ?? pieces.find(({ id }) => id === step)?.id;

export interface Stop {
  at: Point;
  piece?: string | undefined;
}

/** The route on the wide drawing: from the middle of a piece to the next one, around the corners. */
export const wideStops = (map: Drawing, route: string[]): Stop[] =>
  route.map((step) => {
    const piece = map.pieces.find(({ id }) => id === step);
    const [x, y] = piece
      ? [piece.box[0]! + piece.box[2]! / 2, piece.box[1]! + piece.box[3]! / 2]
      : map.points[step]!.at;
    return { at: [x!, y!], piece: pieceOf(map, step) };
  });

const SPEED = 430;

/** A request on its way, at constant speed. */
export class Trip {
  private leg = 0;
  /** From 0 to 1 within the leg, so that the drawing may change size on the way. */
  private along = 0;
  private waiting = 0;

  constructor(
    public stops: Stop[],
    private hold: Record<string, number> = {},
  ) {}

  get done() {
    return this.leg >= this.stops.length - 1;
  }

  get at(): Point {
    const from = this.stops[this.leg]!.at;
    const to = (this.stops[this.leg + 1] ?? this.stops[this.leg]!).at;
    return [from[0] + (to[0] - from[0]) * this.along, from[1] + (to[1] - from[1]) * this.along];
  }

  /** Moves on and returns the pieces it entered. */
  step(seconds: number): string[] {
    const entered: string[] = [];
    const waited = Math.min(this.waiting, seconds);
    this.waiting -= waited;
    let left = (seconds - waited) * SPEED;
    while (left > 0 && !this.done) {
      const from = this.stops[this.leg]!.at;
      const next = this.stops[this.leg + 1]!;
      const length = Math.hypot(next.at[0] - from[0], next.at[1] - from[1]);
      const rest = length * (1 - this.along);
      if (rest > left) {
        this.along += left / length;
        break;
      }
      left -= rest;
      this.leg++;
      this.along = 0;
      if (!next.piece) continue;
      entered.push(next.piece);
      this.waiting = this.hold[next.piece] ?? 0;
      if (this.waiting) break;
    }
    return entered;
  }
}

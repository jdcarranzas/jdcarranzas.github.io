/** The network of Journey Analytics: sessions that travel along the observed probabilities. */
import { network } from '../data/journey-analytics.json';

const PER_SECOND = 22;
const MOST_DOTS = 700;
const { entries, links, exits, elsewhere, goal } = network;

/** Sessions that were on each page: the ones that went on and the ones that left. */
const visits = exits.map((left, page) =>
  links.reduce((sum, { from, count }) => sum + (from === page ? count : 0), left),
);
export const allSessions = entries.reduce((sum, { sessions }) => sum + sessions, elsewhere);

/** Share of the sessions that end in registration, without simulating them. */
export function exactRate() {
  let reach = visits.map((_, page) => Number(page === goal));
  for (let i = 0; i < 1000; i++)
    reach = reach.map((_, page) =>
      page === goal
        ? 1
        : links.reduce(
            (sum, { from, to, count }) =>
              sum + (from === page ? (count / visits[page]!) * reach[to]! : 0),
            0,
          ),
    );
  return (
    entries.reduce((sum, { page, sessions }) => sum + sessions * reach[page]!, 0) / allSessions
  );
}

export interface Dot {
  from: number;
  to: number;
  /** From 0 to 1 along the link. */
  along: number;
  /** Where the session ended: it left, or it registered. */
  end: 'left' | 'registered' | null;
  opacity: number;
  /** So that dots on the same link do not hide each other. */
  shift: readonly [x: number, y: number];
}

/** Knows nothing about the drawing. Same seed, same sessions. */
export class Simulation {
  dots: Dot[] = [];
  sessions = 0;
  registered = 0;
  /** From 1 to 0 after each registration. */
  flash = 0;
  private due = 0;
  private seed = 11;

  step(seconds: number) {
    this.due += seconds * PER_SECOND;
    for (; this.due >= 1 && this.dots.length < MOST_DOTS; this.due--) this.enter();
    this.flash = Math.max(0, this.flash - seconds * 1.5);
    for (const dot of this.dots) {
      if (dot.end) {
        dot.opacity -= seconds * (dot.end === 'registered' ? 0.5 : 1.6);
        continue;
      }
      dot.along += seconds * 1.25;
      if (dot.along < 1) continue;
      if (dot.to !== goal) {
        this.hop(dot, dot.to);
        continue;
      }
      Object.assign(dot, { end: 'registered', opacity: 1 });
      this.registered++;
      this.flash = 1;
    }
    this.dots = this.dots.filter(({ opacity }) => opacity > 0);
  }

  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  private enter() {
    this.sessions++;
    let left = this.random() * allSessions;
    const entry = entries.find(({ sessions }) => (left -= sessions) < 0);
    // It never saw one of the ten pages: it counts, and there is nothing to draw.
    if (!entry) return;
    const { page } = entry;
    const shift = [(this.random() - 0.5) * 6, (this.random() - 0.5) * 6] as const;
    const dot: Dot = { from: page, to: page, along: 0, end: null, opacity: 0.9, shift };
    this.hop(dot, page);
    this.dots.push(dot);
  }

  /** The next page, or out. */
  private hop(dot: Dot, page: number) {
    let left = this.random() * visits[page]!;
    const link = links.find(({ from, count }) => from === page && (left -= count) < 0);
    Object.assign(dot, link ? { from: page, to: link.to, along: 0 } : { to: page, end: 'left' });
  }
}

export const tally = ({ sessions, registered }: Simulation) => [
  `simulated sessions ${sessions.toLocaleString('en-US')}`,
  `reached registration ${registered.toLocaleString('en-US')} (${sessions ? `${((100 * registered) / sessions).toFixed(1)}%` : '–'})`,
];

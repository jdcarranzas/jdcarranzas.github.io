import data from '../data/timeline.json' with { type: 'json' };

declare const BUILD_DATE: string | undefined;

/** Dates are years with decimals. Tones and shapes are the ones of the design board. */
interface Entry {
  when: string;
  title: string;
  place: string;
  from: number;
  to: number;
  logo: string;
  tone: 'ink' | 'muted' | 'surface';
}
export interface Study extends Entry {
  /** What the chart writes next to a course. A degree has none. */
  short?: string;
}
export interface Milestone extends Entry {
  description: string;
  /** Its name in the row of the phone, where the title does not fit. */
  tab: string;
  job: boolean;
}

export const START = 2015;
const today = typeof BUILD_DATE === 'undefined' ? new Date() : new Date(BUILD_DATE);
/** The month of the build, a little after its start: December 2026 is 2026.95. */
export const END = Number((today.getUTCFullYear() + (today.getUTCMonth() + 0.4) / 12).toFixed(2));
/** The chart goes up to the end of that year. */
export const LAST_YEAR = Math.floor(END);
export const QUARTER = 0.25;

export const studies = data.studies as Study[];
/** In order of date. The current job, without an end, goes on past the end of the chart. A degree takes its dates from its study; every other milestone is a job. */
export const milestones = data.milestones.map((milestone) => {
  const degree = studies.find(({ title }) => title === milestone.title);
  return { ...degree, ...milestone, to: milestone.to ?? degree?.to ?? END + 0.02, job: !degree };
}) as Milestone[];
export const jobs = milestones.filter(({ job }) => job);
export const degrees = studies.filter(({ short }) => !short);
export const courses = studies.filter(({ short }) => short);

export const clamp = (date: number) => Math.min(END, Math.max(START, date));
export const activeAt = ({ from, to }: { from: number; to: number }, date: number) =>
  date >= from && date < to;

/** The milestone that was chosen, while it lasted. If not, the job of that date or, between jobs, the last milestone that had started. */
export const mainAt = (date: number, chosen?: Milestone) =>
  chosen && activeAt(chosen, date)
    ? chosen
    : (jobs.find((job) => activeAt(job, date)) ??
      milestones.findLast(({ from }) => from <= date + 1e-6)!);

/** All that can go below the main milestone. A job only does when a degree was chosen. */
export const companions = [...jobs, ...studies];
export const companionsAt = (date: number, main = mainAt(date)) =>
  companions.filter((one) => activeAt(one, date) && one.title !== main.title);
export const headingFor = (main: Milestone) =>
  main.job ? 'Studying at the same time' : 'At the same time';

/** Its line below the main milestone: second when an earlier study was still going on. A job takes the first, which its degree left. */
export const lineOf = (one: Study | Milestone) =>
  studies.slice(0, Math.max(0, studies.indexOf(one))).some((other) => activeAt(other, one.from))
    ? 1
    : 0;

/** Choosing a milestone lands a little after its start, as on the board. */
export const dateOf = (milestone: Milestone) => milestone.from + 0.08;

export const nearest = (date: number) =>
  milestones.reduce((best, one) =>
    Math.abs(one.from - date) < Math.abs(best.from - date) ? one : best,
  );

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
/** The dates have two decimals, so 2020.83 must still be November. */
export const monthOf = (date: number) =>
  `${MONTHS[Math.min(11, Math.floor((date % 1) * 12 + 0.05))]} ${Math.floor(date)}`;

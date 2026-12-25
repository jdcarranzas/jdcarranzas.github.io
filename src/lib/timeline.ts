import data from '../data/timeline.json' with { type: 'json' };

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
export const END = 2026.95;
export const QUARTER = 0.25;

export const studies = data.studies as Study[];
/** In order of date. A degree takes its dates from its study; every other milestone is a job. */
export const milestones = data.milestones.map((milestone) => {
  const degree = studies.find(({ title }) => title === milestone.title);
  return { ...degree, ...milestone, job: !degree };
}) as Milestone[];
export const jobs = milestones.filter(({ job }) => job);
export const degrees = studies.filter(({ short }) => !short);
export const courses = studies.filter(({ short }) => short);

export const clamp = (date: number) => Math.min(END, Math.max(START, date));
export const activeAt = ({ from, to }: { from: number; to: number }, date: number) =>
  date >= from && date < to;

/** The job of that date or, between jobs, the last milestone that had started. */
export const mainAt = (date: number) =>
  jobs.find((job) => activeAt(job, date)) ??
  milestones.findLast(({ from }) => from <= date + 1e-6)!;

/** What was studied on that date, besides the main milestone. */
export const studiesAt = (date: number) =>
  studies.filter((study) => activeAt(study, date) && study.title !== mainAt(date).title);

/** Its line in "Studying at the same time": second when an earlier study was still going on. */
export const lineOf = (study: Study) =>
  studies.slice(0, studies.indexOf(study)).some((other) => activeAt(other, study.from)) ? 1 : 0;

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

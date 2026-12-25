/** The eight rules of the app, applied to a child of any age from 0 to 20 years. */
import { life } from '../data/siembra-futuro.json';

const YEAR = 365.25;
export type Sex = 'male' | 'female';
interface Rule {
  name: string;
  from: number;
  /** The last day or year inside the window. */
  to: number;
  unit: string;
  only?: string;
}
export const { catalog, start: START, end: END, stops, services } = life;
export const rules: Rule[] = life.rules;

export const yearsAt = (day: number) => Math.floor(day / YEAR);

export function ageAt(day: number) {
  if (day < 60) return `${day} ${day === 1 ? 'day' : 'days'}`;
  const years = yearsAt(day);
  return years < 2 ? `${Math.floor(day / (YEAR / 12))} months` : `${years} years`;
}
/** For the slider: two days of the same year must not sound the same. */
export const describeAge = (day: number) =>
  day < 60 ? ageAt(day) : `${ageAt(day)}, day ${day.toLocaleString('en-US')}`;

function ruleStatus({ from, to, unit, only }: Rule, day: number, sex: Sex) {
  if (only && only !== sex) return 'not shown';
  const age = unit === 'days' ? day : yearsAt(day);
  return age > to ? 'overdue' : age >= from ? 'due now' : 'upcoming';
}

/** One per rule and then one per service, in the order of the data. */
export const statuses = (day: number, sex: Sex) => [
  ...rules.map((rule) => ruleStatus(rule, day, sex)),
  ...services.map(({ from, to }) => {
    const years = yearsAt(day);
    return years < from ? 'later' : to !== null && years > to ? 'closed' : 'open';
  }),
];

/** Where a window starts and how long it is, as shares of the 20 years. */
export function span({ from, to, unit }: { from: number; to: number | null; unit?: string }) {
  const day = unit === 'days' ? 1 : END / 20;
  const start = (from * day) / END;
  return { start, length: to === null ? 1 - start : ((to + 1 - from) * day) / END };
}

export function storyAt(day: number, sex: Sex) {
  const all = statuses(day, sex);
  const count = (status: string) => all.filter((other) => other === status).length;
  const [due, overdue, upcoming] = [count('due now'), count('overdue'), count('upcoming')];
  const now =
    ['nothing is', 'one thing is', 'two things are', 'three things are'][due] ??
    `${due} things are`;
  return `At ${ageAt(day)}, ${now} due now, ${overdue || 'no'} ${overdue === 1 ? 'window has' : 'windows have'} passed and ${upcoming || 'none'} ${upcoming === 1 ? 'is' : 'are'} still ahead. Eight rules worked that out; no model was asked.`;
}

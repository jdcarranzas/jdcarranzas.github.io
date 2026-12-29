/** The filter of AI News Agent on its golden set, with any score as the cutoff. */
import { golden } from '../data/ai-news-agent.json';

export interface Case {
  title: string;
  /** Labelled by a person. */
  relevant: boolean;
  /** Given by the model, from 1 to 10. */
  score: number;
  level: string;
  note?: string;
}
export const cases: Case[] = golden.cases;
/** The cutoff of the app. The model must also say "relevant", and it only does so from here up. */
export const USED = golden.cutoff;
export const SCORES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export const keeps = ({ score }: Case, cutoff: number) => score >= Math.max(cutoff, USED);
export const right = (one: Case, cutoff: number) => keeps(one, cutoff) === one.relevant;

const relevant = cases.filter((one) => one.relevant).length;

export function figures(cutoff: number) {
  const kept = cases.filter((one) => keeps(one, cutoff));
  const good = kept.filter((one) => one.relevant).length;
  const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
  return {
    f1: ((2 * good) / (kept.length + relevant)).toFixed(3),
    precision: percent(good / kept.length),
    recall: percent(good / relevant),
    lost: relevant - good,
    wrong: kept.length - good,
  };
}

export function storyAt(cutoff: number) {
  if (cutoff === USED)
    return `At ${USED}, the cutoff we use, nothing wrong gets in and one good story is lost.`;
  if (cutoff < USED)
    return `Going lower changes nothing: the model must also say “relevant”, and it only says so from ${USED} up.`;
  return `At ${cutoff}, the newsletter is still clean, but it loses ${figures(cutoff).lost} of ${relevant} good stories.`;
}

/** What happens to a headline. */
export const fate = (one: Case, cutoff: number) =>
  `${one.note ? 'With' : `Labelled ${one.relevant ? 'relevant' : 'not relevant'}, and with`} this cutoff it is ${
    keeps(one, cutoff) ? 'kept' : one.relevant ? 'lost' : 'left out'
  }.`;

/** Beat the filter: eight of the headlines, one by one, with what each one hides. */
export const round = golden.round.map(({ case: i, why }) => ({ ...cases[i]!, why }));
const hits = (answers: boolean[]) => answers.filter(Boolean).length;
/** The row of squares of a player, for a screen reader. */
export const tally = (name: string, answers: boolean[]) =>
  `${name}: ${hits(answers)} right of ${answers.length}`;

/** The end of the game, from whether each answer of the person was right. */
export function result(mine: boolean[]) {
  const [you, filter] = [hits(mine), hits(round.map((one) => right(one, USED)))];
  const all = hits(cases.map((one) => right(one, USED)));
  return {
    count: you > filter ? 'you beat the filter' : you === filter ? 'it’s a tie' : 'the filter wins',
    title: `You ${you}, the filter ${filter}`,
    note: `These eight include the only headline it gets wrong. Over all ${cases.length}, it gets ${all} right. They are all in the eval above, where you can move its cutoff.`,
  };
}

/** What two graders and a person said about 26 patches written by AI, 6 of them with a planted defect. */
import { evals } from '../data/siembra-futuro.json';

export const GRADERS = { script: 'script', judge: 'LLM judge', person: 'person' };
export type Grader = keyof typeof GRADERS;

export interface Patch {
  task: string;
  planted: boolean;
  script: boolean;
  judge: boolean;
  /** Null: the person did not grade it. */
  person: boolean | null;
  /** From the judge, one per criterion, 1 to 5. */
  scores: number[];
  what: string;
}
export const patches: Patch[] = evals.patches;

/** To catch a patch is to reject it. A patch that nobody graded is neither caught nor approved. */
export function tally(grader: Grader) {
  const rejected = patches.filter((patch) => patch[grader] === false);
  const caught = rejected.filter(({ planted }) => planted).length;
  return {
    caught,
    planted: patches.filter(({ planted }) => planted).length,
    falseAlarms: rejected.length - caught,
  };
}

/** Sign, class and words of a verdict. */
export const verdict = (approved: boolean | null) =>
  approved === null
    ? { sign: '·', name: 'ungraded', words: 'not graded' }
    : approved
      ? { sign: '✓', name: 'approved', words: 'approved' }
      : { sign: '✕', name: 'rejected', words: 'rejected' };

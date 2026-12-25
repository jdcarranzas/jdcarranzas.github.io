/** What was hidden in the data of Journey Analytics, and what the engine said about it. */
import { planted } from '../data/journey-analytics.json';

export interface Hidden {
  name: string;
  kind: 'data problem' | 'behaviour';
  hidden: string;
  found: string;
}
/** What the generator hides in each journey: 15 problems in the data, and then the behaviours. */
export const journeys = planted.journeys.map(({ name, rows, behaviours }) => ({
  name,
  items: [
    ...planted.problems.map((problem, i): Hidden => {
      const count = rows[i]!.toLocaleString('en-US');
      return {
        name: problem[0]!.toUpperCase() + problem.slice(1),
        kind: 'data problem',
        hidden: `${count} planted among the page loads of “${name}”.`,
        found: `Exactly ${count}.`,
      };
    }),
    ...behaviours.map((behaviour): Hidden => ({ ...behaviour, kind: 'behaviour' })),
  ],
}));
export const hiddenThings = journeys.reduce((sum, { items }) => sum + items.length, 0);

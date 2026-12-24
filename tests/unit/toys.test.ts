import { expect, test } from 'vitest';
import { alone } from '../../src/lib/toys';

test('a toy that starts pauses the others, not itself', () => {
  const paused: string[] = [];
  const [first] = ['first', 'second', 'third'].map((name) => alone(() => paused.push(name)));
  first!();
  expect(paused).toEqual(['second', 'third']);
});

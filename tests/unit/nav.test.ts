import { expect, test } from 'vitest';
import { menuFor, pathLabel } from '../../src/lib/nav';

const files = [
  '../pages/index.astro',
  '../pages/404.astro',
  '../pages/projects/index.astro',
  '../pages/now.astro',
];
const labels = (path: string) => menuFor(path, files).map(({ label }) => label);

test('shows only pages that exist, and home only from other pages', () => {
  expect(labels('/')).toEqual(['Projects', 'Now']);
  expect(labels('/now/')).toEqual(['← Home', 'Projects', 'Now']);
});

test('marks the current page, and its section from an inner page', () => {
  const current = (path: string) => menuFor(path, files).map((item) => item.current);
  expect(current('/projects/')).toEqual([undefined, 'page', undefined]);
  expect(current('/projects/thesis/')).toEqual([undefined, 'true', undefined]);
});

test('labels the path', () => {
  expect(pathLabel('/')).toBe('jdcarranzas');
  expect(pathLabel('/projects/thesis/')).toBe('projects / thesis');
});

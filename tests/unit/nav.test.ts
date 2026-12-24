import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { MENU, menuFor, pathLabel } from '../../src/lib/nav';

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

test('the menu has the routes of the stories', () => {
  const stories = globSync('docs/historias/tanda-*.md')
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  const routes = (text: string) => [...text.matchAll(/`(\/[a-z-]+)`/g)].map(([, r]) => `${r}/`);
  const menu = MENU.map(({ href }) => href);
  // /projects is only named inside WEB-03; the other pages have a "Ruta" line.
  for (const href of menu) expect(routes(stories)).toContain(href);
  const pages = stories.match(/^\*\*Rutas?:\*\*.*$/gm)!.flatMap(routes);
  expect(pages.length).toBeGreaterThan(0);
  for (const page of pages) expect(menu).toContain(page);
});

test('labels the path', () => {
  expect(pathLabel('/')).toBe('jdcarranzas');
  expect(pathLabel('/projects/thesis/')).toBe('projects / thesis');
});

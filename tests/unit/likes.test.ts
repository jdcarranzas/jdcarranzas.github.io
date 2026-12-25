import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { likes, projects } from '../../src/data/likes.json';

test('8 things, 6 projects and 23 links between them', () => {
  expect(likes).toHaveLength(8);
  expect(projects).toHaveLength(6);
  expect(likes.flatMap((like) => like.projects)).toHaveLength(23);
});

test('every link leads to a project of the graph, and every project has a page', () => {
  const slugs = projects.map(({ slug }) => slug);
  for (const like of likes) {
    expect(new Set(like.projects).size, like.name).toBe(like.projects.length);
    expect(slugs, like.name).toEqual(expect.arrayContaining(like.projects));
  }
  for (const slug of slugs) expect(existsSync(`src/sheets/${slug}.astro`), slug).toBe(true);
});

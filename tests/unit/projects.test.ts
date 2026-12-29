import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, test } from 'vitest';
import newsData from '../../src/data/ai-news-agent.json';
import thesisData from '../../src/data/bayesian-cointegrated-panels.json';
import incidentData from '../../src/data/incidentops.json';
import journeyData from '../../src/data/journey-analytics.json';
import keycloakData from '../../src/data/keycloak-e2e.json';
import siembraData from '../../src/data/siembra-futuro.json';
import { held } from '../../src/lib/triage';
import { projectHref, projectSchema, skillSlug } from '../../src/lib/projects';

const files = globSync('content/projects/*.json').map((file) => ({
  id: basename(file, '.json'),
  raw: JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>,
}));
const projects = files.map(({ id, raw }) => ({ id, ...projectSchema.parse(raw) }));

test('every field is required', () => {
  const { raw } = files[0]!;
  for (const field of Object.keys(raw)) {
    const rest = { ...raw };
    delete rest[field];
    expect(projectSchema.safeParse(rest).success, field).toBe(false);
  }
});

test('the order has no ties', () => {
  expect(new Set(projects.map(({ order }) => order)).size).toBe(projects.length);
});

test('no template writes the figure of a card', () => {
  const templates = globSync('src/**/*.{astro,ts}').map((file) => ({
    file,
    text: readFileSync(file, 'utf8'),
  }));
  const figures = projects.flatMap(({ figure }) => figure ?? []);
  expect(figures.length).toBeGreaterThan(0);
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const { value, label } of figures) {
    // A one-digit figure is everywhere in code: it only counts as a whole text.
    const figure =
      value.length > 1
        ? new RegExp(`(?<![\\w./])${escape(value)}(?![\\w/])`)
        : new RegExp(`>\\s*${value}\\s*<|(['"\`])${value}\\1`);
    const found = templates.filter(({ text }) => figure.test(text) || text.includes(label));
    expect(
      found.map(({ file }) => file),
      `${value} · ${label}`,
    ).toEqual([]);
  }
});

test('links to the page, to the repo of earlier work, or nowhere', () => {
  const project = projects.find(({ profile }) => profile)!;
  const repo = 'https://github.com/a/b';
  expect(projectHref('x', { ...project, draft: true })).toBe(null);
  expect(projectHref('x', { ...project, draft: false })).toBe('/projects/x/');
  expect(projectHref('x', { ...project, draft: false, profile: null, repo })).toBe(repo);
});

test('skills are readable in the address', () => {
  expect(['CI/CD', 'Mutation testing', 'R'].map(skillSlug)).toEqual([
    'ci-cd',
    'mutation-testing',
    'r',
  ]);
});

test('a project page declares where its data come from, and repeats the figure of its card', () => {
  const thesis = projects.find(({ id }) => id === 'bayesian-cointegrated-panels')!;
  expect(thesis.figure!.value).toBe(thesisData.coverage.find(({ weeks }) => weeks === 100)!.long);
  const keycloak = projects.find(({ id }) => id === 'keycloak-e2e')!;
  const { failed, logins } = keycloakData.drills.replica;
  expect(keycloak.figure!.value).toBe(`${failed}/${logins}`);
  const siembra = projects.find(({ id }) => id === 'siembra-futuro')!;
  const { rules, caught } = siembraData.mutation;
  expect(siembra.figure!.value).toBe(`${caught}/${rules}`);
  const journey = projects.find(({ id }) => id === 'journey-analytics')!;
  const { network, ci, tests } = journeyData;
  const { rate, low, high } = network.observed;
  expect(journey.figure).toEqual({
    value: `${rate}%`,
    label: `synthetic registration rate, 95% interval ${low.toFixed(1)}–${high.toFixed(1)}%`,
  });
  expect(journey.skills['CI/CD']).toBe(
    `${ci.green} of ${ci.runs} runs green, median ${ci.median}.`,
  );
  expect(journey.skills.Python).toContain(`${tests} tests`);
  const incident = projects.find(({ id }) => id === 'incidentops')!;
  expect(incident.figure!.value).toBe(`${held}/${incidentData.shield.length}`);
  const news = projects.find(({ id }) => id === 'ai-news-agent')!;
  expect(news.figure!.value).toBe(newsData.filterF1.toFixed(3));
  for (const file of globSync('src/sheets/*.astro')) {
    const data = JSON.parse(
      readFileSync(`src/data/${basename(file, '.astro')}.json`, 'utf8'),
    ) as typeof thesisData;
    expect(data.source.url, file).toMatch(/^https:/);
    expect(data.source.measured, file).toMatch(/^\d{4}/);
  }
});

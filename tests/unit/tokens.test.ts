import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseTokens } from '../../src/lib/tokens';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const tokens = parseTokens(css);

test('every color is registered, and written for the page and both panels', () => {
  const names = [
    'bg',
    'ink',
    'muted',
    'surface',
    'on',
    'accent',
    'acc-text',
    'line',
    'card',
    'shadow',
    'onacc',
  ];
  expect(Object.keys(tokens)).toEqual(names);
  for (const panel of ['.inv', '.blk'] as const)
    expect(Object.keys(parseTokens(css, panel))).toEqual(names);
  for (const name of names) {
    expect(css).toContain(`@property --${name} {`);
    expect(tokens[name]!.dark, `${name} in dark`).toMatch(/^#/);
  }
});

test('no other file writes a color', () => {
  const found = globSync('src/**/*.{astro,css,ts}')
    .filter((file) => !file.endsWith('tokens.css'))
    .flatMap((file) =>
      [
        ...readFileSync(file, 'utf8').matchAll(
          /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(/gi,
        ),
      ].map(([color]) => `${file}: ${color}`),
    );
  expect(found).toEqual([]);
});

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
};

const pairs = [
  ['ink', 'bg'],
  ['ink', 'card'],
  ['muted', 'bg'],
  ['muted', 'card'],
  ['acc-text', 'bg'],
  ['acc-text', 'card'],
  ['on', 'surface'],
  ['onacc', 'accent'],
] as const;
test.each(['', '.inv', '.blk'] as const)(
  'every text has a contrast of 4.5 or more in both themes (panel: %s)',
  (panel) => {
    const colors = parseTokens(css, panel);
    for (const theme of ['light', 'dark'] as const)
      for (const [text, background] of pairs)
        expect(
          contrast(colors[text]![theme], colors[background]![theme]),
          `${text} on ${background} in ${theme}`,
        ).toBeGreaterThanOrEqual(4.5);
  },
);

test('the only text in accent is care, patience and breaks, in the title of the home', () => {
  // On dark its contrast is 2.6:1, under the minimum: an exception that Juan asked for (2026-12-29).
  const found = globSync('src/**/*.{astro,css}').flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/([^{}]*)\{[^{}]*[^-]color: var\(--accent\)/g)].map(
      ([, selector]) =>
        `${file.replaceAll('\\', '/')}: ${selector!.trim().split('\n').at(-1)!.trim()}`,
    ),
  );
  expect(found).toEqual(['src/pages/index.astro: .key']);
  const home = readFileSync('src/pages/index.astro', 'utf8');
  expect([...home.matchAll(/class="key">(\w+)</g)].map(([, word]) => word)).toEqual([
    'care',
    'patience',
    'breaks',
  ]);
});

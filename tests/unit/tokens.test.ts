import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseTokens } from '../../src/lib/tokens';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const tokens = parseTokens(css);

test('the ten colors of the canvas are registered', () => {
  const names = [
    'bg',
    'ink',
    'muted',
    'surface',
    'on',
    'accent',
    'line',
    'card',
    'shadow',
    'onacc',
  ];
  expect(Object.keys(tokens)).toEqual(names);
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

test.each([
  ['ink', 'bg'],
  ['ink', 'card'],
  ['muted', 'bg'],
  ['muted', 'card'],
  ['accent', 'bg'],
  ['accent', 'card'],
  ['on', 'surface'],
  ['onacc', 'accent'],
])('%s on %s has a contrast of 4.5 or more in both themes', (text, background) => {
  for (const theme of ['light', 'dark'] as const)
    expect(contrast(tokens[text]![theme], tokens[background]![theme])).toBeGreaterThanOrEqual(4.5);
});

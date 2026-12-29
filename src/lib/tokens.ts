export type Tokens = Record<string, { light: string; dark: string }>;

/** The colors of tokens.css, for what CSS variables cannot reach: the favicon and the contrast test. */
export function parseTokens(css: string, panel: '' | '.inv' | '.blk' = ''): Tokens {
  const read = (selector: string) => {
    const block = css.split(new RegExp(`^ *${selector.replace(/[().[\]]/g, '\\$&')} \\{`, 'm'))[1];
    return Object.fromEntries(
      [...(block?.split('}')[0] ?? '').matchAll(/--([\w-]+): (#\w{6});/g)].map((match) => [
        match[1]!,
        match[2]!,
      ]),
    );
  };
  const light = read(panel || ':root');
  // The accent panel is the same in both themes.
  const dark = { ...light, ...read(`:root:not([data-theme='light'])${panel && ` ${panel}`}`) };
  return Object.fromEntries(
    Object.keys(light).map((name) => [name, { light: light[name]!, dark: dark[name]! }]),
  );
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
/** Contrast between two colors of six hex digits, as WCAG defines it. */
export const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
};

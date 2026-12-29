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

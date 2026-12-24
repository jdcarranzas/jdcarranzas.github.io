/** The colors of tokens.css, for what CSS variables cannot reach: the favicon and the contrast test. */
export function parseTokens(css: string): Record<string, { light: string; dark: string }> {
  return Object.fromEntries(
    [...css.matchAll(/--(\w+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(([, name, light, dark]) => [
      name!,
      { light: light!, dark: dark! },
    ]),
  );
}

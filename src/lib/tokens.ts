/** The colors of tokens.css, for what CSS variables cannot reach: the favicon and the contrast test. */
export function parseTokens(css: string): Record<string, { light: string; dark: string }> {
  const read = (part: string) => [...part.matchAll(/--(\w+): (#\w{6});/g)];
  const [light, dark] = css.split('@media screen');
  const darkValues = Object.fromEntries(read(dark!).map(([, name, value]) => [name!, value!]));
  return Object.fromEntries(
    read(light!).map(([, name, value]) => [name!, { light: value!, dark: darkValues[name!]! }]),
  );
}

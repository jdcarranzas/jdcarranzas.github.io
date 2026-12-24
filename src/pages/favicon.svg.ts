import { parseTokens } from '../lib/tokens';
import css from '../styles/tokens.css?raw';

/** The logo on its own dark square, so that it reads on light and dark browser tabs. */
export function GET() {
  const { bg, ink, accent } = parseTokens(css);
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -32 114 114">` +
      `<rect x="-7" y="-32" width="114" height="114" fill="${bg!.dark}"/>` +
      `<g fill="none" stroke="${ink!.dark}" stroke-width="14"><path d="M31 0V30A12 12 0 0 1 7 30"/>` +
      `<path d="M79.8 13.4A18 18 0 1 0 79.8 36.6"/></g>` +
      `<rect x="88" y="38" width="12" height="12" fill="${accent!.dark}"/></svg>`,
    { headers: { 'Content-Type': 'image/svg+xml' } },
  );
}

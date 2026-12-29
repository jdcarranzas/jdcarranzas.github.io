// Draws public/social.png, the image that networks show with a link to the site. Run it with `just social`.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const font = (file) => readFileSync(`node_modules/@fontsource-variable/${file}`).toString('base64');
const tokens = readFileSync('src/styles/tokens.css', 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html>
<style>
  ${tokens}
  @font-face { font-family: serif2; src: url(data:font/woff2;base64,${font('newsreader/files/newsreader-latin-opsz-normal.woff2')}); }
  @font-face { font-family: sans2; font-weight: 100 900; src: url(data:font/woff2;base64,${font('inter/files/inter-latin-wght-normal.woff2')}); }
  body { position: relative; box-sizing: border-box; width: 1200px; height: 630px; margin: 0; padding: 60px 64px; overflow: hidden; background: var(--bg); color: var(--ink); }
  h1 { position: relative; margin: 0; font: 400 104px/1.02 serif2; letter-spacing: -0.015em; }
  p { position: absolute; bottom: 56px; left: 64px; margin: 0; font: 500 40px/1.2 sans2; }
  svg { position: absolute; top: 96px; right: -150px; width: 600px; overflow: visible; }
</style>
<svg viewBox="0 0 520 480" fill="none" stroke="var(--accent)">
  <path d="M392 118A172 172 0 1 0 392 362" stroke-width="116" />
  <rect x="424" y="330" width="128" height="128" fill="var(--accent)" stroke="none" />
</svg>
<h1>Built with care,<br />measured with<br />patience, tested<br />till it breaks.</h1>
<p>Juan David Carranza-Sánchez</p>`);
await page.evaluate('document.fonts.ready.then(() => true)');
await page.screenshot({ path: 'public/social.png' });
await browser.close();

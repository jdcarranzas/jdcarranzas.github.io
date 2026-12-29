import { expect, test } from '@playwright/test';
import { contrast } from '../../src/lib/tokens';
import { routes } from './routes';

for (const [width, height] of [
  [768, 1024],
  [844, 390],
] as const)
  test(`at ${width} × ${height} the shape of the logo is clear of the title`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const route of [
      '/',
      '/404.html',
      '/research/',
      '/how-i-work-with-ai/',
      '/now/',
      '/about/',
    ]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const crossed = await page.evaluate(() => {
        const shape = document.querySelector('.shape')!.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(document.querySelector('h1')!);
        return [...text.getClientRects()].filter(
          // The square goes on to the right, out of the box of the drawing.
          (line) => line.right > shape.left && line.top < shape.bottom && line.bottom > shape.top,
        ).length;
      });
      expect(crossed, `${route}: lines of the title under the shape`).toBe(0);
    }
  });

for (const theme of ['dark', 'light'])
  test(`the focus of the keyboard stands out on every ground, in ${theme}`, async ({ page }) => {
    // It opens every page of the site: its time grows with them.
    test.setTimeout(45_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((name) => localStorage.setItem('theme', name), theme);
    const grounds = new Set<string>();
    for (const route of routes) {
      await page.goto(route);
      // From here on, focus counts as coming from the keyboard.
      await page.keyboard.press('Tab');
      const found = await page.evaluate(() => {
        // Nothing to press sits on the accent block yet: a link put there checks it.
        document.querySelector('.blk')?.insertAdjacentHTML('beforeend', '<a href="/">Link</a>');
        const clear = 'rgba(0, 0, 0, 0)';
        const all = document.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, summary, [tabindex="0"]',
        );
        return [...all]
          .filter((e) => e.checkVisibility({ visibilityProperty: true }))
          .map((e) => {
            e.focus({ preventScroll: true });
            // The outline is drawn outside of the element.
            let ground = e.parentElement!;
            while (getComputedStyle(ground).backgroundColor === clear && ground.parentElement)
              ground = ground.parentElement;
            const { outlineStyle, outlineColor } = getComputedStyle(e);
            return {
              name: e.outerHTML.slice(0, 90),
              focused: document.activeElement === e,
              style: outlineStyle,
              color: outlineColor,
              ground: getComputedStyle(ground).backgroundColor,
              panel: ground.matches('.inv') ? 'inv' : ground.matches('.blk') ? 'blk' : 'page',
            };
          })
          .filter(({ focused }) => focused);
      });
      expect(found.length, route).toBeGreaterThan(0);
      for (const { name, style, color, ground, panel } of found) {
        grounds.add(panel);
        expect.soft(style, `${route}: ${name}`).toBe('solid');
        const ratio = contrast(hex(color), hex(ground));
        expect.soft(ratio, `${route}: ${name}, ${color} on ${ground}`).toBeGreaterThanOrEqual(3);
      }
    }
    expect([...grounds].sort()).toEqual(['blk', 'inv', 'page']);
  });

/** `rgb(47, 43, 255)` as `#2f2bff`. */
const hex = (color: string) =>
  `#${color
    .match(/\d+/g)!
    .slice(0, 3)
    .map((channel) => Number(channel).toString(16).padStart(2, '0'))
    .join('')}`;

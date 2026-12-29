import { expect, test } from '@playwright/test';
import { routes } from './routes';
import { SMALL } from './screen';

for (const route of routes) {
  test(`${route} fits, can be tapped and can be read`, async ({ page, viewport }) => {
    await page.goto(route);

    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(width, 'page width (no sideways scroll)').toBeLessThanOrEqual(viewport!.width);

    const cutTitles = await page
      .locator('h1, h2, h3')
      .evaluateAll((titles) =>
        titles.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
      );
    expect.soft(cutTitles, 'titles wider than their box').toEqual([]);

    const smallTargets = await page
      .locator('a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]')
      .evaluateAll(
        (elements, small) =>
          elements
            .filter((e) => e.checkVisibility())
            // Exception: links inside running text.
            .filter((e) => {
              const paragraph = e.matches('a') ? e.closest('p') : null;
              return !paragraph || paragraph.textContent.trim() === e.textContent.trim();
            })
            .filter((e) => {
              const { width, height } = e.getBoundingClientRect();
              const least = e.matches(small) ? 24 : 44;
              return width < least || height < least;
            })
            .map((e) => e.outerHTML.slice(0, 120)),
        SMALL,
      );
    expect
      .soft(smallTargets, 'touch targets under 44 × 44 px, or under 24 × 24 for the exceptions')
      .toEqual([]);

    const smallTexts = await page.evaluate(() => {
      const found: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement!;
        const text = walker.currentNode.textContent!.trim();
        // SVG text shrinks with its drawing.
        const scale = parent instanceof SVGGraphicsElement ? parent.getScreenCTM()!.a : 1;
        const size = parseFloat(getComputedStyle(parent).fontSize) * scale;
        if (text && parent.checkVisibility() && size < 11) found.push(text.slice(0, 80));
      }
      return found;
    });
    expect.soft(smallTexts, 'texts under 11 px').toEqual([]);
  });
}

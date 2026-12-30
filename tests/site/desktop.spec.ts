import { expect, test, type Page } from '@playwright/test';
import { routes } from './routes';

const LIFTED = /^matrix\(1, 0, 0, 1, -[45], -[45]\)$/;
const transform = (page: Page, selector: string) =>
  page.locator(selector).evaluate((e) => getComputedStyle(e).transform);

test('the pages use the whole width, and their panels touch the edge', async ({ page }) => {
  // It opens twelve pages.
  test.setTimeout(30_000);
  for (const width of [960, 1025, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/projects/']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const edge = await page.evaluate(() => document.documentElement.clientWidth);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(edge);
      for (const panel of await page.locator('.inv').all()) {
        const { x, width: w } = (await panel.boundingBox())!;
        expect(x + w, `${route} at ${width} px`).toBeCloseTo(edge, 0);
      }
      expect((await page.locator('.blk').boundingBox())!.x).toBeCloseTo(0, 0);
    }
    await page.goto('/');
    const panel = (await page.locator('.panel').boundingBox())!;
    for (const piece of ['.intro', '.pillars']) {
      const { x, width: w } = (await page.locator(piece).boundingBox())!;
      expect(x + w, `${piece} at ${width} px`).toBeLessThan(panel.x);
    }
  }
});

test('at 1025 and 1920 px no page scrolls sideways, and its panels touch an edge', async ({
  page,
}) => {
  // It opens every page of the site, twice: its time grows with them.
  test.setTimeout(45_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1025, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      const edge = await page.evaluate(() => document.documentElement.clientWidth);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(edge);
      // The second figure of a project sits on the corner of the first one.
      for (const panel of await page.locator(':is(.inv, .blk):not(.stat):visible').all()) {
        const { x, width: w } = (await panel.boundingBox())!;
        const gap = Math.min(Math.abs(x), Math.abs(edge - x - w));
        expect(gap, `${route} at ${width} px`).toBeLessThan(1);
      }
    }
  }
});

test('no text of the opening sits on the shape of the logo', async ({ page }) => {
  for (const width of [960, 1025, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/research/', '/how-i-work-with-ai/', '/now/', '/about/']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const crossed = await page.evaluate(() => {
        // The filled parts: the thin circle may pass behind a letter.
        const parts = [...document.querySelectorAll('.shape path, .shape rect')].map((part) => {
          const box = part.getBoundingClientRect();
          const wide = part.getAttribute('stroke-width');
          const half = wide
            ? (Number(wide) / 2) * (part as SVGGraphicsElement).getScreenCTM()!.a
            : 0;
          return { left: box.left - half, top: box.top - half, bottom: box.bottom + half };
        });
        const main = document.querySelector('h1')!.parentElement!;
        const texts = main.querySelectorAll(':scope > :is(h1, p)');
        return [...texts].flatMap((text) => {
          const range = document.createRange();
          range.selectNodeContents(text);
          return [...range.getClientRects()]
            .filter((line) =>
              parts.some(
                (part) =>
                  line.right > part.left && line.top < part.bottom && line.bottom > part.top,
              ),
            )
            .map(() => text.textContent);
        });
      });
      expect(crossed, `${route} at ${width} px`).toEqual([]);
    }
  }
});

test('the menu has the names, and a way home', async ({ page }) => {
  await page.goto('/projects/');
  const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
  await expect(links).toHaveText([
    '← Home',
    'Projects',
    'Research',
    'How I work with AI',
    'Now',
    'About',
  ]);
  for (const link of await links.all()) await expect(link).toBeVisible();
  await expect(page.locator('nav .icon').first()).toBeHidden();
});

// No tile is a link yet: they are added to a real page, with its real styles.
for (const kind of ['btn', 'btn solid', 'tile']) {
  test(`${kind} has the same hard shadow with mouse and keyboard`, async ({ page }) => {
    await page.goto('/404.html');
    await page.locator('main').evaluate((main, name) => {
      main.innerHTML = `<a id="before" href="/">before</a><br /><br /><a id="piece" class="${name}" href="/">Piece</a>`;
    }, kind);
    const piece = page.locator('#piece');
    await expect(piece).toHaveCSS('box-shadow', 'none');

    await piece.hover();
    await expect.poll(() => transform(page, '#piece')).toMatch(LIFTED);
    const shadow = await piece.evaluate(async (e) => {
      await Promise.all(e.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(e).boxShadow;
    });
    expect(shadow).not.toBe('none');

    await page.mouse.move(0, 0);
    await expect(piece).toHaveCSS('box-shadow', 'none');
    await piece.focus();
    await page.keyboard.press('Shift');
    await expect.poll(() => transform(page, '#piece')).toMatch(LIFTED);
    await expect(piece).toHaveCSS('box-shadow', shadow);
    await expect(piece).toHaveCSS('outline-style', 'solid');
  });
}

test('the footer shows the commit and the date of the build', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText(/last build: [0-9a-f]{7} · \d{4}-\d{2}-\d{2}/);
});

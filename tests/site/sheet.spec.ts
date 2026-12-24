import { expect, test, type Page } from '@playwright/test';
import { routes } from './routes';

const THESIS = '/projects/bayesian-cointegrated-panels/';

const drawing = (page: Page) => page.locator('#series').evaluate((e) => e.innerHTML);
const color = (page: Page, selector: string, property: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((e, name) => getComputedStyle(e).getPropertyValue(name), property);

test('the index marks the section in view and leads to each one', async ({ page, isMobile }) => {
  await page.goto(THESIS);
  const index = page.locator(isMobile ? '.story details' : '.story aside');
  if (isMobile) await expect(index.getByRole('link').first()).toBeHidden();
  for (const section of ['Architecture', 'What I’d do differently']) {
    if (isMobile) await index.locator('summary').click();
    await index.getByRole('link', { name: section }).click();
    await expect(page.getByRole('heading', { name: section })).toBeInViewport({ ratio: 1 });
    await expect(index.locator('[aria-current]')).toHaveCount(1);
    await expect(index.locator('[aria-current]')).toContainText(section);
  }
});

test('a shock is seen without scrolling, and a channel restarts both drawings', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(THESIS);
  const shock = page.getByRole('button', { name: 'shock spend' });
  await shock.scrollIntoViewIfNeeded();
  await page.locator('#series').scrollIntoViewIfNeeded();
  await expect(shock).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#series')).toBeInViewport({ ratio: 0.99 });
  const before = await drawing(page);
  await shock.click();
  expect(await drawing(page)).not.toBe(before);

  const channel = page.getByRole('button', { name: 'channel 2' });
  await channel.focus();
  await page.keyboard.press('Enter');
  await expect(channel).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#series .shock')).toHaveCount(1);
  await expect(page.locator('#series')).toContainText('settled · 4 wk');
  await expect(page.locator('#shares')).toContainText('settles ~4 wk');
  await expect(page.locator('#shares')).toHaveAttribute('aria-label', /channel 2.*clicks 34%/);
});

test('moves only on screen, and stops with pause or reduced motion', async ({ page }) => {
  await page.goto(THESIS);
  const moves = async () => {
    const before = await drawing(page);
    await page.waitForTimeout(700);
    return (await drawing(page)) !== before;
  };
  await page.locator('#s06').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await moves(), 'off screen').toBe(false);
  await page.locator('#series').scrollIntoViewIfNeeded();
  await expect.poll(moves, 'on screen').toBe(true);
  await page.getByRole('button', { name: 'pause' }).click();
  expect(await moves(), 'paused').toBe(false);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#series').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'play' })).toBeVisible();
  expect(await moves(), 'reduced motion').toBe(false);
});

test('the labels of both drawings do not touch', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(THESIS);
  for (const channel of [1, 2, 3]) {
    await page.getByRole('button', { name: `channel ${channel}` }).click();
    await page.getByRole('button', { name: 'shock spend' }).click();
    for (const plot of ['#series', '#shares']) {
      const touching = await page.locator(plot).evaluate((e) => {
        const box = e.getBoundingClientRect();
        const labels = [...e.querySelectorAll('span')].map((span) => ({
          text: span.textContent,
          at: span.getBoundingClientRect(),
        }));
        return [
          ...labels
            .filter(
              ({ at }) => at.left < box.left || at.right > box.right || at.bottom > box.bottom,
            )
            .map(({ text }) => `${text} is cut`),
          ...labels.flatMap(({ text, at }, i) =>
            labels
              .slice(i + 1)
              .filter(
                ({ at: b }) =>
                  at.left < b.right &&
                  b.left < at.right &&
                  at.top + 1 < b.bottom &&
                  b.top + 1 < at.bottom,
              )
              .map(({ text: other }) => `${text} / ${other}`),
          ),
        ];
      });
      expect(touching, `${plot}, channel ${channel}`).toEqual([]);
    }
  }
});

test('the drawings follow the theme and the width', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(THESIS);
  const matches = async () => {
    const accent = await color(page, '.number', 'color');
    expect(await color(page, '#series path.sessions', 'stroke')).toBe(accent);
    expect(await color(page, '#shares path.sessions', 'fill')).toBe(accent);
    return accent;
  };
  const dark = await matches();
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  expect(await matches()).not.toBe(dark);

  const { height } = page.viewportSize()!;
  await page.setViewportSize({ width: 1000, height });
  const plot = (await page.locator('#series').boundingBox())!;
  const lines = (await page.locator('#series svg').boundingBox())!;
  expect(lines.width).toBeCloseTo(plot.width - 92, 0);
});

test('figures fit in their tiles at every width', async ({ page, isMobile }) => {
  for (const route of routes.filter((path) => /^\/projects\/.+/.test(path))) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of isMobile ? [360, 390] : [960, 1000, 1050, 1100, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const cut = await page
        .locator('.big')
        .evaluateAll((figures) =>
          figures.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
        );
      expect(cut, `${route} at ${width} px`).toEqual([]);
    }
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('both drawings are there, already settled, without buttons', async ({ page }) => {
    await page.goto(THESIS);
    await expect(page.locator('#series')).toContainText('settled · 10 wk');
    await expect(page.locator('#shares')).toContainText('settles ~10 wk');
    await expect(page.locator('#shock')).toBeHidden();
  });
});

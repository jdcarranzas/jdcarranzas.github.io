import { expect, test, type Page } from '@playwright/test';
import { parseTokens } from '../../src/lib/tokens';
import { readFileSync } from 'node:fs';
import { routes } from './routes';

const { bg } = parseTokens(readFileSync('src/styles/tokens.css', 'utf8'));
const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const LIGHT = rgb(bg!.light);
const DARK = rgb(bg!.dark);
const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const theme = (page: Page) => page.getByRole('switch', { name: 'Dark mode' });

test('one theme for the whole site, also in tabs that are already open', async ({ context }) => {
  // It opens every page of the site, twice: its time grows with them.
  test.setTimeout(30_000);
  const pages = await Promise.all(
    routes.map(async (route) => {
      const page = await context.newPage();
      await page.goto(route);
      return page;
    }),
  );
  expect(await background(pages[0]!)).toBe(DARK);
  await expect(theme(pages[0]!)).toBeChecked();
  await theme(pages[0]!).tap();
  for (const page of pages) {
    await expect.poll(() => background(page), page.url()).toBe(LIGHT);
    await expect(theme(page)).not.toBeChecked();
  }
  for (const route of routes) {
    await pages[0]!.goto(route);
    expect(await background(pages[0]!), route).toBe(LIGHT);
    await expect(theme(pages[0]!)).not.toBeChecked();
  }
});

test('a reload in light never paints dark', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'light');
    const seen = ((window as unknown as { seen: string[] }).seen = []) as string[];
    const look = () => {
      if (document.body) seen.push(getComputedStyle(document.body).backgroundColor);
      if (seen.length < 20) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/');
  const seen = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  await expect.poll(async () => (await seen()).length).toBe(20);
  expect(new Set(await seen())).toEqual(new Set([LIGHT]));
});

test('the theme fades in 0.45 s, or at once with reduced motion', async ({ page }) => {
  await page.goto('/');
  await theme(page).tap();
  const during = await background(page);
  expect(during).not.toBe(LIGHT);
  await expect.poll(() => background(page)).toBe(LIGHT);
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).transitionDuration),
  ).toBe('0.45s');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await theme(page).tap();
  expect(await background(page)).toBe(DARK);
});

test('prints in light', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });
  expect(await background(page)).toBe(LIGHT);
});

for (const route of routes) {
  test(`${route} has a header of 72 px or less with logo, path and switch`, async ({ page }) => {
    await page.goto(route);
    const header = page.locator('body header');
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(72);
    await expect(header.getByRole('img', { name: 'Home' })).toBeInViewport({ ratio: 1 });
    await expect(header.locator('.path')).toBeInViewport({ ratio: 1 });
    await expect(theme(page)).toBeInViewport({ ratio: 1 });
  });
}

test('the menu opens and closes by touch and by keyboard', async ({ page }) => {
  await page.goto('/404.html');
  const summary = page.locator('header summary');
  const links = page.locator('header details a');

  await summary.tap();
  await expect(links.first()).toBeVisible();
  await summary.tap();
  await expect(links.first()).toBeHidden();
  await summary.tap();
  await page.locator('footer').tap();
  await expect(links.first()).toBeHidden();

  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(links.first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(links.first()).toBeHidden();
  await expect(summary).toBeFocused();

  // Choosing a page closes it, also when the page does not reload.
  await summary.tap();
  await links.first().evaluate((link) => link.addEventListener('click', (e) => e.preventDefault()));
  await links.first().tap();
  await expect(links.first()).toBeHidden();
});

test('the header is fixed in portrait and scrolls away in landscape', async ({ page }) => {
  await page.goto('/');
  const position = () => page.locator('body header').evaluate((e) => getComputedStyle(e).position);
  expect(await position()).toBe('sticky');
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await position()).toBe('relative');
});

test('the home opens with its title, its introduction and a button, and the logo after', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const piece of ['h1', 'h1 + p', 'main .btn >> nth=0'])
    await expect(page.locator(piece), piece).toBeInViewport({ ratio: 1 });
  const button = (await page.locator('main .btn').first().boundingBox())!;
  const logo = (await page.getByRole('img', { name: 'JC monogram' }).boundingBox())!;
  expect(logo.y).toBeGreaterThan(button.y + button.height);
});

test('the timeline starts with the latest', async ({ page }) => {
  await page.goto('/');
  const lists = page.locator('.timeline ol');
  await expect(lists.nth(0).locator('h3').first()).toHaveText('Senior Data Scientist');
  await expect(lists.nth(0).locator('h3').last()).toHaveText('B.Sc. Economics');
  await expect(lists.nth(1).locator('li').first()).toContainText('2026-2');
  await expect(lists.nth(1).locator('li').last()).toContainText('Jun 2020');
});

test('the filters leave the list in view', async ({ page }) => {
  await page.goto('/projects/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#projects h2').first()).toBeInViewport({ ratio: 1 });
  for (const button of await page.locator('[data-pillar]:is(button)').all())
    await expect(button).toBeInViewport({ ratio: 1 });
});

test('the title of the home is 240 px tall or less', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  expect((await page.locator('h1').boundingBox())!.height).toBeLessThanOrEqual(240);
});

// No page uses cards or tiles yet: they are added to a real page, with its real styles.
for (const kind of ['btn', 'card', 'tile']) {
  test(`${kind} answers while it is pressed, and nothing sticks after`, async ({ page }) => {
    await page.goto('/404.html');
    await page.locator('main').evaluate((main, name) => {
      main.innerHTML = `<a id="piece" class="${name}" href="/">Piece</a>`;
      main.addEventListener('click', (event) => event.preventDefault());
    }, kind);
    const piece = page.locator('#piece');
    const { x, y } = (await piece.boundingBox())!;
    await page.mouse.move(x + 20, y + 20);
    await expect(piece).toHaveCSS('box-shadow', 'none');
    await page.mouse.down();
    await expect(piece).not.toHaveCSS('box-shadow', 'none');
    await page.mouse.up();
    await expect(piece).toHaveCSS('box-shadow', 'none');
  });
}

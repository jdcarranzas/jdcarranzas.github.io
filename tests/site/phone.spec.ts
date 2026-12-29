import { expect, test, type Page } from '@playwright/test';
import { parseTokens } from '../../src/lib/tokens';
import { readFileSync } from 'node:fs';
import { routes } from './routes';

const { bg, accent } = parseTokens(readFileSync('src/styles/tokens.css', 'utf8'));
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
  test(`${route} has a header of 72 px or less with logo, five drawings and switch`, async ({
    page,
  }) => {
    await page.goto(route);
    const header = page.locator('body header');
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(72);
    await expect(header.getByRole('img', { name: 'Home' })).toBeInViewport({ ratio: 1 });
    for (const name of ['Projects', 'Research', 'How I work with AI', 'Now', 'About'])
      await expect(header.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
    // The logo is the only way home.
    await expect(header.getByRole('link', { name: /Home/ })).toHaveCount(1);
    await expect(header.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(theme(page)).toBeInViewport({ ratio: 1 });
  });
}

test('the page where one is has a bar in the accent, and says so', async ({ page }) => {
  const current = page.locator('header nav a[aria-current]');
  await page.goto('/projects/');
  await expect(current).toHaveAccessibleName('Projects');
  await expect(current).toHaveAttribute('aria-current', 'page');
  await expect(current).toHaveCSS('box-shadow', `${rgb(accent!.dark)} 0px -3px 0px 0px inset`);
  await page.goto('/projects/siembra-futuro/');
  await expect(current).toHaveAccessibleName('Projects');
  await page.goto('/');
  await expect(current).toHaveCount(0);
});

test('the first visit is dark, also on a phone in light', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await background(page)).toBe(DARK);
  await expect(page.locator('header .moon')).toBeVisible();
  await theme(page).tap();
  await expect(page.locator('header .sun')).toBeVisible();
  await expect(page.locator('header .moon')).toBeHidden();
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

test('the filters leave the count and the arrows in view', async ({ page }) => {
  await page.goto('/projects/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#count')).toBeInViewport({ ratio: 1 });
  for (const button of await page.locator('[data-pillar]:is(button), .arrows button').all())
    await expect(button).toBeInViewport({ ratio: 1 });
});

for (const width of [360, 390])
  test(`at ${width} px the accent block is clear of the arrows and of the next figure`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['/', '/projects/']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const block = (await page.locator('.blk').boundingBox())!;
      const next = page.locator('.arrows').getByRole('button', { name: 'Next project' });
      for (let i = 0; i < 8; i++) {
        // The box of the text, which can be wider than its element.
        const left = await page.locator('.arrows').evaluate((arrows) => {
          const range = document.createRange();
          range.selectNodeContents(arrows.querySelector('.peek')!);
          const boxes = [range, ...arrows.querySelectorAll('button')].map((e) =>
            e.getBoundingClientRect(),
          );
          return Math.min(...boxes.filter(({ width: w }) => w).map((box) => box.left));
        });
        expect(left, `${route}, project ${i}`).toBeGreaterThanOrEqual(block.x + block.width);
        await next.tap();
      }
    }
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

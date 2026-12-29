import { expect, test, type Page } from '@playwright/test';
import { expectStops } from './screen';

const canvas = (page: Page) => page.locator('.dot-toy canvas');
/** Paint per pixel, from 0 to 255, in a part of the panel given in shares of its size. */
const paint = (page: Page, [x, y, w, h]: number[]) =>
  canvas(page).evaluate(
    (element, at) => {
      const e = element as HTMLCanvasElement;
      const { data } = e
        .getContext('2d')!
        .getImageData(at.x! * e.width, at.y! * e.height, at.w! * e.width, at.h! * e.height);
      let sum = 0;
      for (let i = 3; i < data.length; i += 4) sum += data[i]!;
      return sum / (data.length / 4);
    },
    { x, y, w, h },
  );
const drawing = (page: Page) => canvas(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL());
const PAGES = ['/', '/projects/'];

for (const route of PAGES) {
  test(`${route}: the dots fill the panel, and the toy starts under the text and above the list`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.dot-toy.ready')).toHaveCount(1);
    for (const corner of [
      [0, 0, 0.15, 0.1],
      [0.85, 0, 0.15, 0.1],
      [0, 0.9, 0.15, 0.1],
      [0.85, 0.9, 0.15, 0.1],
    ])
      expect(await paint(page, corner), `corner ${corner}`).toBeGreaterThan(1);

    // The big dots: opaque pixels.
    const toy = await canvas(page).evaluate((element) => {
      const e = element as HTMLCanvasElement;
      const { data } = e.getContext('2d')!.getImageData(0, 0, e.width, e.height);
      const box = e.getBoundingClientRect();
      const scale = box.width / e.width;
      const found = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3]! < 200) continue;
        const [x, y] = [(i / 4) % e.width, Math.floor(i / 4 / e.width)];
        found.left = Math.min(found.left, x);
        found.right = Math.max(found.right, x);
        found.top = Math.min(found.top, y);
        found.bottom = Math.max(found.bottom, y);
      }
      return {
        right: box.left + found.right * scale,
        top: box.top + found.top * scale,
        bottom: box.top + found.bottom * scale,
      };
    });
    const text = (await page.locator('.blk > :not(.dot-toy, script)').boundingBox())!;
    const list = (await page.locator('.blk ~ ul').boundingBox())!;
    const scrolled = await page.evaluate(() => scrollY);
    expect(scrolled).toBe(0);
    expect(toy.top).toBeGreaterThanOrEqual(text.y + text.height);
    expect(toy.right <= list.x + 1 || toy.bottom <= list.y + 1, JSON.stringify({ toy, list })).toBe(
      true,
    );
  });

  test(`${route}: the toy moves only on screen, and is still with reduced motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Low enough for the end of the page to leave the panel out.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
    await page.goto(route);
    const moves = async () => {
      const before = await drawing(page);
      await page.waitForTimeout(300);
      return before !== (await drawing(page));
    };
    await page.locator('.blk').scrollIntoViewIfNeeded();
    await expect.poll(moves, 'on screen').toBe(true);
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expectStops(moves);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.blk').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await moves(), 'reduced motion').toBe(false);
  });
}

test('home: the figure and the toy follow the project, and stay on the last one', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.dot-toy.ready')).toHaveCount(1);
  const rows = page.locator('#work li');
  const figure = page.locator('.figures p:visible .value');
  const count = await rows.count();
  expect(count).toBe(6);
  const drawings = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (!isMobile) await (i % 2 ? rows.nth(i).locator('a').focus() : rows.nth(i).hover());
    else {
      await expect(page.locator('#work li:visible')).toHaveCount(1);
      await expect(rows.nth(i)).toBeVisible();
      const after = (await rows.nth((i + 1) % count).getAttribute('data-figure'))!;
      await expect(page.locator('.peek')).toHaveText(after);
    }
    await expect(page.locator('.figures .on')).toHaveCount(1);
    await expect(figure).toHaveText((await rows.nth(i).getAttribute('data-figure'))!);
    drawings.add(await drawing(page));
    if (isMobile) await page.getByRole('button', { name: 'Next project' }).tap();
  }
  expect(drawings.size, 'each project has its own toy').toBe(count);
  if (isMobile) return;
  await page.mouse.move(5, 5);
  await expect(rows.nth(count - 1)).toHaveClass(/\bon\b/);
});

test('earlier work shows only the plain dots', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/');
  await expect(page.locator('.dot-toy.ready')).toHaveCount(1);
  const MIDDLE = [0, 0.3, 0.6, 0.4];
  const toy = await paint(page, MIDDLE);
  const plain: string[] = [];
  for (const name of ['lyrics_generator', 'RunForestRun']) {
    if (isMobile) await page.getByRole('button', { name: 'Previous project' }).tap();
    else await page.locator('#projects li', { hasText: name }).hover();
    await expect(page.locator('#projects li.on')).toContainText(name);
    expect(await paint(page, MIDDLE)).toBeLessThan(toy);
    plain.push(await drawing(page));
  }
  expect(plain[0]).toBe(plain[1]);
});

test('sliders are drawn by the page, in one accent also while pressed', async ({ page }) => {
  await page.goto('/projects/ai-news-agent/');
  const slider = page.getByRole('slider', { name: 'score needed to get in' });
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toHaveCSS('appearance', 'none');
  const { x, y, width, height } = (await slider.boundingBox())!;
  await page.mouse.move(x + width * 0.7, y + height / 2);
  await page.mouse.down();
  // The thumb is under the pointer: its middle, still pressed, has the color of the token.
  const shot = await page.screenshot({
    clip: { x: x + width * 0.7 - 2, y: y + height / 2 - 2, width: 4, height: 4 },
  });
  await page.mouse.up();
  const color = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const board = document.createElement('canvas').getContext('2d')!;
    board.drawImage(image, 0, 0);
    return [...board.getImageData(1, 1, 1, 1).data.slice(0, 3)];
  }, shot.toString('base64'));
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent'),
  );
  const expected = accent.match(/\d+/g)!.map(Number);
  color.forEach((channel, i) => expect(Math.abs(channel - expected[i]!)).toBeLessThan(6));
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every project is on the home with its figure, over plain dots', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#work li:visible')).toHaveCount(6);
    await expect(page.locator('.arrows')).toBeHidden();
    await expect(page.locator('.dot-toy')).toHaveCSS('background-image', /radial-gradient/);
  });
});

test('on paper every project is there, and no panel is dark', async ({ page }) => {
  await page.emulateMedia({ media: 'print' });
  for (const [route, count] of [
    ['/', 6],
    ['/projects/', 8],
  ] as const) {
    await page.goto(route);
    await expect(page.locator('.blk ~ ul > li:visible')).toHaveCount(count);
    const ground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    for (const panel of await page.locator('.inv, .blk').all())
      await expect(panel).toHaveCSS('background-color', ground);
  }
});

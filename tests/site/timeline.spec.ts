import { expect, test, type Page } from '@playwright/test';
import { START, jobs, milestones, monthOf, studies } from '../../src/lib/timeline';
import { expectOnScreen, expectStops, scroll, toTop } from './screen';

const chart = (page: Page) => page.getByRole('slider', { name: 'Career timeline' });
const detail = (page: Page) => page.locator('.travel .detail');
const title = (page: Page) => detail(page).getByRole('heading', { level: 3 });
const button = (page: Page, name: string) =>
  page.locator('.milestones').getByRole('button', { name });

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await toTop(page.locator('.travel'));
}
/** The site says where it ends: the month of its build. */
const endOf = async (page: Page) => Number(await chart(page).getAttribute('aria-valuemax'));
/** Where a date is, as a share of the width of the chart. */
async function shareOf(page: Page, date: number) {
  const { width } = (await chart(page).boundingBox())!;
  const years = Math.floor(await endOf(page)) + 1 - START;
  return (18 + ((date - START) / years) * (width - 36)) / width;
}
/** A finger that goes from one point of the chart to another, given as shares of its size. */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  const box = (await chart(page).boundingBox())!;
  const at = ([x, y]: [number, number]) => [
    { x: box.x + x * box.width, y: box.y + y * box.height },
  ];
  const session = await page.context().newCDPSession(page);
  const send = (type: string, touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints } as never);
  await send('touchStart', at(from));
  for (let i = 1; i <= 10; i++)
    await send(
      'touchMove',
      at([from[0] + ((to[0] - from[0]) * i) / 10, from[1] + ((to[1] - from[1]) * i) / 10]),
    );
  await send('touchEnd', []);
}

test('it opens at the end, and the milestones are in the order of the board', async ({ page }) => {
  await open(page);
  await expect(title(page)).toHaveText('Senior Data Scientist');
  const names = await page.locator('.milestones .name').allTextContents();
  expect(names).toEqual(milestones.map((one) => one.title));
  await expect(page.locator('.list')).toBeHidden();
});

test('the keyboard: a quarter with the arrows, and Home and End', async ({ page }) => {
  await open(page);
  const end = await endOf(page);
  await chart(page).focus();
  await page.keyboard.press('Home');
  await expect(title(page)).toHaveText('B.Sc. Economics');
  await expect(chart(page)).toHaveAttribute('aria-valuenow', '2015.00');
  await page.keyboard.press('ArrowRight');
  await expect(chart(page)).toHaveAttribute('aria-valuenow', '2015.25');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await expect(chart(page)).toHaveAttribute('aria-valuenow', (end - 0.25).toFixed(2));
  await expect(chart(page)).toHaveAttribute(
    'aria-valuetext',
    new RegExp(`^${monthOf(end - 0.25)}: Senior Data Scientist`),
  );
});

test('each milestone leads to its date, and nothing moves', async ({ page, isMobile }) => {
  await open(page);
  const top = await scroll(page);
  const { height } = (await page.locator('.travel').boundingBox())!;
  for (const { title: name } of milestones) {
    if (isMobile) await button(page, name).tap();
    else await button(page, name).hover();
    await expect(title(page)).toHaveText(name);
    await expect(button(page, name)).toHaveAttribute('aria-current', 'true');
    expect((await page.locator('.travel').boundingBox())!.height, name).toBe(height);
  }
  expect(await scroll(page)).toBe(top);
});

test('the M.Sc. has its job below; traveling, the job is first again', async ({
  page,
  isMobile,
}) => {
  await open(page);
  const heading = detail(page).getByRole('heading', { level: 4 });
  const below = detail(page).locator('.study.on');
  const masters = button(page, 'M.Sc. Statistics');
  await (isMobile ? masters.tap() : masters.click());
  await expect(title(page)).toHaveText('M.Sc. Statistics');
  await expect(heading).toHaveText('At the same time');
  await expect(below).toHaveCount(2);
  await expect(below.first()).toContainText('Senior Data Analyst');
  await expect(below.first()).toContainText('Kinesso');
  await expect(chart(page)).toHaveAttribute(
    'aria-valuetext',
    /^Feb 2021: M\.Sc\. Statistics, .*At the same time: Senior Data Analyst, /,
  );

  await chart(page).press('ArrowRight');
  await expect(title(page)).toHaveText('Senior Data Analyst');
  await expect(heading).toHaveText('Studying at the same time');
  await expect(below.first()).toContainText('M.Sc. Statistics');
});

test('the pointer travels, with an animation that ends', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/');
  const box = (await chart(page).boundingBox())!;
  await chart(page).hover({ position: { x: box.width * 0.2, y: 100 } });
  await expect(title(page)).toHaveText('B.Sc. Economics');
  await expect(page.locator('.studying')).not.toHaveClass(/\bon\b/);
  const pixels = () => chart(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  await expectStops(async () => {
    const before = await pixels();
    await page.waitForTimeout(300);
    return before !== (await pixels());
  });
});

test('every logo has the name of its institution next to it', async ({ page }) => {
  await open(page);
  for (const { title: name, place } of [...milestones, ...studies]) {
    const row = page.locator('.travel :is(article, .study)', { hasText: name }).first();
    await expect(row, name).toContainText(place);
  }
  const masks = await page
    .locator('.travel .logo')
    .evaluateAll((logos) => logos.map((logo) => getComputedStyle(logo).maskImage));
  for (const mask of masks) expect(mask).toMatch(/^url\(/);
  expect(new Set(masks).size).toBe(8);
});

for (const [width, screen] of [
  [390, 844],
  [360, 704],
] as const)
  test(`at ${width} × ${screen}, the chart and the detail share the screen`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile);
    await page.setViewportSize({ width, height: screen });
    await open(page);
    for (const { title: name } of milestones) {
      await button(page, name).tap();
      await expectOnScreen(
        page,
        [chart(page), page.locator('.milestones'), detail(page)],
        name,
        screen,
      );
    }
  });

test('a tap on the chart, a swipe across it, and a swipe down that scrolls', async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile);
  await open(page);
  await expect(chart(page)).toHaveCSS('touch-action', 'pan-y pinch-zoom');
  const { width, height } = (await chart(page).boundingBox())!;
  const top = await scroll(page);
  // The row of squares goes to the nearest milestone; the rest of the chart, to the date under the finger.
  const itau = (await shareOf(page, jobs[0]!.from)) * width;
  await chart(page).tap({ position: { x: itau - 4, y: height - 27 } });
  await expect(title(page)).toHaveText('Personal Bank Intern');
  await chart(page).tap({ position: { x: width * 0.2, y: 60 } });
  await expect(title(page)).toHaveText('B.Sc. Economics');
  expect(await scroll(page)).toBe(top);

  test.skip(browserName !== 'chromium', 'only Chromium can send a real gesture');
  await drag(page, [0.2, 0.5], [await shareOf(page, 2023), 0.55]);
  await expect(title(page)).toHaveText('Senior Data Analyst');
  expect(await scroll(page)).toBe(top);

  // The chart is near the end of the page: room to scroll.
  await page.evaluate(() => scrollBy(0, -100));
  await drag(page, [0.2, 0.9], [0.22, 0.1]);
  await expect.poll(() => scroll(page)).toBeGreaterThan(top - 50);
  await expect(title(page), 'scrolling does not travel').toHaveText('Senior Data Analyst');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('there is a list, with the latest first', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.travel')).toBeHidden();
    const lists = page.locator('.list ol');
    await expect(lists.nth(0).locator('h3').first()).toHaveText('Senior Data Scientist');
    await expect(lists.nth(0).locator('h3').last()).toHaveText('B.Sc. Economics');
    await expect(lists.nth(1).locator('li').first()).toContainText('2026-2');
    await expect(lists.nth(1).locator('li').last()).toContainText('Jun 2020');
  });
});

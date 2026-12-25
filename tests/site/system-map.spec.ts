import { expect, test, type Page } from '@playwright/test';

// The wide drawing. The narrow one has its own tests, in line-map.spec.ts.

const SIEMBRA = '/projects/siembra-futuro/';
/** Of the map: the page has other toys. */
const button = (page: Page, name: string) =>
  page
    .locator('.tile', { has: page.locator('#system-map') })
    .getByRole('button', { name, exact: true });
const piece = (page: Page, id: string) => page.locator(`#piece-${id}`);
const dot = (page: Page) => page.locator('.traveller');
const position = (page: Page) => dot(page).evaluate((e) => (e as HTMLElement).style.transform);
const lit = (page: Page) =>
  page
    .locator('.piece.lit')
    .evaluateAll((all) => all.map((e) => e.id.replace('piece-', '')).sort());
async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
  await page.emulateMedia({ reducedMotion });
  await page.goto(SIEMBRA);
  await page.locator('#system-map').scrollIntoViewIfNeeded();
}

test('goes through the requests by itself, only on screen, until it is touched', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await open(page);
  const moves = async () => {
    const before = await position(page);
    await page.waitForTimeout(300);
    return (await position(page)) !== before;
  };
  await expect.poll(moves, 'on screen').toBe(true);
  await page.locator('#s06').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await moves(), 'off screen').toBe(false);
  await page.locator('#system-map').scrollIntoViewIfNeeded();
  await button(page, 'pause').click();
  await page.locator('#system-map').scrollIntoViewIfNeeded();
  expect(await moves(), 'paused').toBe(false);
  await button(page, 'play').click();
  await page.locator('#system-map').scrollIntoViewIfNeeded();
  await expect(button(page, 'timeline'), 'the next request').toHaveAttribute(
    'aria-pressed',
    'true',
    {
      timeout: 40_000,
    },
  );

  await button(page, 'schools').click();
  await page.locator('#system-map').scrollIntoViewIfNeeded();
  await expect(page.locator('#map-hint')).toHaveText('pick any request to send it again');
  await expect(dot(page)).toBeHidden({ timeout: 30_000 });
  expect(await lit(page)).toEqual(['api', 'browser', 'db', 'profile', 'schools']);
  await page.waitForTimeout(4000);
  await expect(button(page, 'schools'), 'it stays').toHaveAttribute('aria-pressed', 'true');
  await expect(dot(page)).toBeHidden();
});

test('the pieces light up in the order of the code, each when the dot enters it', async ({
  page,
}) => {
  test.setTimeout(30_000);
  await open(page);
  // Every frame of the trip is recorded in the page: a piece is on for less than a slow poll.
  const seen = page.evaluate(
    () =>
      new Promise<{ id: string; away: number }[]>((resolve) => {
        const dot = document.querySelector<HTMLElement>('.traveller')!;
        const entered: { id: string; away: number }[] = [];
        let sent = false;
        document
          .querySelector('[data-value="timeline"]')!
          .addEventListener('click', () => (sent = true));
        const look = () => {
          const here = document.querySelector('.piece.here');
          if (sent && here && here.id !== `piece-${entered.at(-1)?.id}`) {
            const [a, b] = [dot.getBoundingClientRect(), here.getBoundingClientRect()];
            const [x, y] = [a.x + a.width / 2, a.y + a.height / 2];
            const away = Math.max(b.left - x, x - b.right, b.top - y, y - b.bottom);
            entered.push({ id: here.id.replace('piece-', ''), away });
          }
          if (sent && dot.hidden) resolve(entered);
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );
  await button(page, 'timeline').click();
  await page.locator('#system-map').scrollIntoViewIfNeeded();
  const entered = await seen;
  // Back in the browser the trip is over, in that same frame.
  const route = ['browser', 'api', 'profile', 'db', 'profile', 'rules', 'api'];
  expect(entered.map(({ id }) => id)).toEqual(route);
  // A slow frame moves the dot 22 px at most.
  for (const { id, away } of entered) expect(away, id).toBeLessThan(22);
});

test('with reduced motion there is no dot: the whole route is marked', async ({ page }) => {
  await open(page, 'reduce');
  await expect(dot(page)).toBeHidden();
  await expect(page.locator('#map-play')).toBeHidden();
  const base = ['api', 'browser', 'db', 'profile'];
  const story = page.locator('.map-stories .on');
  expect(await lit(page)).toEqual([...base, 'explainer', 'gemini', 'rules'].sort());

  await button(page, 'has no key').click();
  expect(await lit(page)).toEqual([...base, 'explainer', 'rules'].sort());
  await expect(piece(page, 'gemini')).toContainText('no key');
  await expect(piece(page, 'gemini')).toHaveClass(/broken/);
  await expect(story).toContainText('nothing is broken');

  await button(page, 'timeline').click();
  expect(await lit(page)).toEqual([...base, 'rules'].sort());
  await button(page, 'down').click();
  await expect(piece(page, 'db')).toContainText('down');
  for (const request of ['timeline', 'schools', 'explain a procedure']) {
    await button(page, request).click();
    expect(await lit(page), request).toEqual(base);
    await expect(story).toContainText('every request ends in an error');
  }
  await button(page, 'changes one word').click();
  await expect(button(page, 'up'), 'the cases of the AI need the database').toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(story).toContainText('thrown away');
});

test('every piece opens its reason, with its price and its source', async ({ page }) => {
  await open(page, 'reduce');
  const pieces = await page.locator('.piece').all();
  expect(pieces).toHaveLength(11);
  for (const one of pieces) {
    await one.click();
    const why = page.locator(`#${await one.getAttribute('aria-controls')}`);
    await expect(why).toBeVisible();
    await expect(one).toHaveAttribute('aria-expanded', 'true');
    for (const text of ['instead of', 'the price', 'written down in'])
      await expect(why).toContainText(text);
    await expect(page.locator('.why:visible')).toHaveCount(1);
  }
});

test('texts fit in the pieces', async ({ page }) => {
  await open(page, 'reduce');
  await page.evaluate(() => document.fonts.ready);
  await button(page, 'has no key').click();
  for (const width of [1040, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const cut = await page
      .locator('.piece, .map-notes > span')
      .evaluateAll((all) =>
        all
          .filter((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight)
          .map((e) => e.textContent),
      );
    expect(cut, `${width} px`).toEqual([]);
    const twoLines = await page
      .locator('.piece > *')
      .evaluateAll((all) =>
        all.filter((e) => e.getBoundingClientRect().height > 20).map((e) => e.textContent),
      );
    expect(twoLines, `${width} px`).toEqual([]);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the first route is marked and every reason can be read', async ({ page }) => {
    await page.goto(SIEMBRA);
    expect(await lit(page)).toContain('gemini');
    await expect(page.locator('.why:visible')).toHaveCount(11);
    await expect(dot(page)).toBeHidden();
    await expect(page.locator('.map-row').first()).toBeHidden();
    const boxes = await page
      .locator('.why')
      .evaluateAll((all) =>
        all.map((e) => e.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })),
      );
    const sorted = boxes.sort((a, b) => a.top - b.top);
    sorted.slice(1).forEach(({ top }, i) => expect(top).toBeGreaterThanOrEqual(sorted[i]!.bottom));
  });
});

import { expect, test, type Page } from '@playwright/test';

const SIEMBRA = '/projects/siembra-futuro/';
/** Of the map: the page has other toys. */
const button = (page: Page, name: string) =>
  page
    .locator('.tile', { has: page.locator('#system-map') })
    .getByRole('button', { name, exact: true });
/** What the AI does: a native menu on the narrow drawing, buttons on the wide one. */
const pickCase = async (page: Page, name: string) => {
  const menu = page.getByRole('combobox', { name: 'the AI…' });
  if (await menu.isVisible()) await menu.selectOption(name);
  else await button(page, name).click();
};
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

  await pickCase(page, 'has no key');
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
  await pickCase(page, 'changes one word');
  await expect(button(page, 'up'), 'the cases of the AI need the database').toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(story).toContainText('thrown away');
});

test('every piece opens its reason, with its price and its source', async ({ page, isMobile }) => {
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
    if (!isMobile) await expect(page.locator('.why:visible')).toHaveCount(1);
  }
});

test('texts fit in the pieces', async ({ page, isMobile }) => {
  await open(page, 'reduce');
  await page.evaluate(() => document.fonts.ready);
  await pickCase(page, 'has no key');
  for (const width of isMobile ? [360, 390, 700] : [1040, 1100, 1280]) {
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

test('on a phone, the map is a path that opens in place and never scrolls by itself', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  await open(page, 'reduce');
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await button(page, 'schools').click();
  await button(page, 'down').click();
  expect(await height(), 'changing the request does not move the page').toBe(before);

  // The reason, right below the row of its piece, and nothing above it moves.
  await expect(page.locator('.why:visible')).toHaveCount(0);
  const top = (await piece(page, 'rules').boundingBox())!;
  await piece(page, 'rules').click();
  const why = (await page.locator('#why-rules').boundingBox())!;
  const after = (await piece(page, 'rules').boundingBox())!;
  expect(why.y - after.y - after.height).toBeLessThan(20);
  expect(why.y).toBeGreaterThanOrEqual(after.y + after.height);
  expect((await piece(page, 'schools').boundingBox())!.y).toBeGreaterThan(why.y + why.height);
  expect(after.height).toBe(top.height);
  await piece(page, 'profile').click();
  await expect(page.locator('.why:visible'), 'one per row').toHaveCount(1);
  await piece(page, 'profile').click();
  await expect(page.locator('.why:visible')).toHaveCount(0);

  // The request waits until the first piece can be seen.
  await open(page);
  await button(page, 'schools').evaluate((e) => {
    scrollTo(0, e.getBoundingClientRect().top + scrollY - 700);
  });
  await button(page, 'schools').click();
  await page.waitForTimeout(500);
  const start = await position(page);
  await page.waitForTimeout(300);
  expect(await position(page), 'waits').toBe(start);
});

test('at 390 × 844, options, story and route share the screen, and nothing jumps', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  test.setTimeout(60_000);
  await open(page);
  const menu = page.getByRole('combobox', { name: 'the AI…' });
  await button(page, 'timeline').evaluate((e) => {
    scrollTo(0, e.getBoundingClientRect().top + scrollY - 80);
  });
  const scroll = await page.evaluate(() => scrollY);
  const mapTop = (await page.locator('#system-map').boundingBox())!.y;
  const header = (await page.locator('header').first().boundingBox())!;

  const send: [string, () => Promise<unknown>][] = [
    ['schools', () => button(page, 'schools').click()],
    ['timeline', () => button(page, 'timeline').click()],
    ...['changes one word', 'takes over 3 s', 'has no key', 'quotes the law exactly'].map(
      (name): [string, () => Promise<unknown>] => [name, () => menu.selectOption(name)],
    ),
    ['down', () => button(page, 'down').click()],
  ];
  for (const [name, choose] of send) {
    await choose();
    const shown = [
      ...['timeline', 'schools', 'explain a procedure', 'up', 'down'].map((option) =>
        button(page, option),
      ),
      menu,
      page.locator('.map-stories .on'),
      piece(page, 'browser'),
      // The last row of the routes.
      piece(page, 'db'),
      piece(page, 'gemini'),
    ];
    for (const one of shown) {
      const { y, height } = (await one.boundingBox())!;
      expect(y, name).toBeGreaterThanOrEqual(header.y + header.height);
      expect(y + height, name).toBeLessThanOrEqual(844);
    }
    expect(await page.evaluate(() => scrollY), name).toBe(scroll);
    expect((await page.locator('#system-map').boundingBox())!.y, name).toBe(mapTop);
  }
  await expect(page.locator('.map-stories .on')).toContainText('every request ends in an error');

  // The longest route, whole.
  await menu.selectOption('quotes the law exactly');
  // Every frame of the trip: the lowest and highest places of the dot.
  const [high, low] = await page.evaluate(
    () =>
      new Promise<[number, number]>((resolve) => {
        const dot = document.querySelector<HTMLElement>('.traveller')!;
        let [high, low] = [Infinity, 0];
        const look = () => {
          if (dot.hidden) return resolve([high, low]);
          const { top, bottom } = dot.getBoundingClientRect();
          [high, low] = [Math.min(high, top), Math.max(low, bottom)];
          requestAnimationFrame(look);
        };
        look();
      }),
  );
  expect(high, 'the dot moved').toBeLessThan(low - 100);
  expect(low, 'the dot stays on screen').toBeLessThanOrEqual(844);
  expect(await lit(page)).toEqual([
    'api',
    'browser',
    'db',
    'explainer',
    'gemini',
    'profile',
    'rules',
  ]);
  expect(await page.evaluate(() => scrollY)).toBe(scroll);

  const cut = await menu.evaluate((e) => {
    const { font, letterSpacing, paddingLeft, paddingRight } = getComputedStyle(e);
    const text = Object.assign(document.createElement('canvas').getContext('2d')!, { font });
    const room = e.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    return [...(e as HTMLSelectElement).options]
      .map(({ text }) => text)
      .filter((o) => text.measureText(o).width + o.length * parseFloat(letterSpacing) > room);
  });
  expect(cut, 'options that do not fit').toEqual([]);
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

import { expect, test, type Page } from '@playwright/test';
import data from '../../src/data/how-i-work.json' with { type: 'json' };
import { expectOnScreen, scroll, toTop } from './screen';

const { cases, stations } = data;
const names = stations.map(({ name }) => name);
const toy = (page: Page) => page.locator('#flow');
const send = (page: Page, i: number) => page.locator(`#flow [data-case="${i}"]`);
const station = (page: Page, name: string) => page.locator('.station').nth(names.indexOf(name));
const play = (page: Page) => page.locator('#flow-play');
/** The texts that can be read now. */
const texts = (page: Page) => page.locator('#flow :is([data-tale], [data-why]):visible');

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto('/how-i-work-with-ai/');
  await page.evaluate(() => document.fonts.ready);
}

test('each case stops where it should, and the stations after it say why', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await expect(play(page)).toBeHidden();
  for (const [i, { stopsAt, story, missed }] of cases.entries()) {
    await send(page, i).click();
    await expect(page.locator('.tales .on')).toContainText(story);
    const end = stopsAt ?? 'me';
    await expect(station(page, end)).toContainText(stopsAt ? 'stopped here' : 'merged');
    await expect(station(page, end)).toHaveClass(stopsAt ? /halt/ : /good/);
    for (const name of names.slice(names.indexOf(end) + 1)) {
      await expect(station(page, name)).toHaveClass(/missed/);
      await station(page, name).click();
      const why = page.locator(`[data-tale="miss ${i} ${names.indexOf(name)}"]:visible`);
      await expect(why).toHaveCount(1);
      await expect(why).toContainText(missed!);
      await expect(page.locator('[data-why]:visible')).toContainText(
        stations[names.indexOf(name)]!.misses,
      );
    }
  }
  // One place for the text on a phone; the story and the station on a wide screen.
  await send(page, 0).click();
  await expect(texts(page)).toHaveCount(isMobile ? 1 : 2);
});

test('it runs by itself, pauses, and a station can be opened with the keyboard', async ({
  page,
}) => {
  test.setTimeout(30_000);
  await open(page, 'no-preference');
  await toTop(send(page, 0));
  await expect(play(page)).toHaveText('pause');
  await expect(station(page, 'builder')).toHaveClass(/here/, { timeout: 12_000 });
  await play(page).click();
  const painted = () =>
    page.evaluate(
      () =>
        document.querySelector('#flow-done')!.getAttribute('d')! +
        document.querySelector<SVGElement>('.sweep[data-station="1"]')!.style.strokeDasharray,
    );
  const before = await painted();
  await page.waitForTimeout(400);
  expect(await painted()).toBe(before);

  await station(page, 'story').focus();
  await page.keyboard.press('Enter');
  await expect(station(page, 'story')).toHaveClass(/here/);
  await expect(page.locator('[data-why="0"]')).toBeVisible();
  await expect(station(page, 'story')).toBeFocused();
  await play(page).click();
  await expect(station(page, 'builder')).toHaveClass(/here/);
});

test('a rejected change goes back to the builder', async ({ page, isMobile }) => {
  test.setTimeout(30_000);
  await page.clock.install();
  await open(page, 'no-preference');
  await toTop(send(page, 0));
  await send(page, 1).click();
  await page.clock.runFor(12_000);
  await expect(station(page, 'harness')).toHaveClass(/halt/);
  // On its way: the dot is between both.
  await page.clock.runFor(6500);
  const dot = page.locator(isMobile ? '.traveller' : '.dot.on');
  await expect(dot).toBeVisible();
  await page.clock.runFor(4500);
  await expect(station(page, 'builder')).toHaveClass(/again/);
  await expect(station(page, 'builder')).toContainText('tries again');
});

test('every text it hides is hidden from a screen reader too', async ({ page }) => {
  await open(page);
  const tree = await toy(page).ariaSnapshot();
  expect(tree).toContain(cases[0]!.story);
  for (const { story } of cases.slice(1)) expect(tree).not.toContain(story);
  for (const { step } of stations) expect(tree).not.toContain(step);
});

test('the six habits lead to the page that shows them', async ({ page }) => {
  await open(page);
  const links = page.locator('.habits a');
  await expect(links).toHaveCount(6);
  for (const link of await links.all())
    await expect(link).toHaveAttribute('href', /^\/projects\/[a-z0-9-]+\/$/);
});

for (const [width, screen] of [
  [390, 844],
  [360, 704],
] as const)
  test(`at ${width} × ${screen}, the cases, the line and the text share the screen, and nothing jumps`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile);
    test.setTimeout(30_000);
    await page.setViewportSize({ width, height: screen });
    await open(page);
    await toTop(send(page, 0));
    const top = await scroll(page);
    const { height } = (await toy(page).boundingBox())!;
    const check = async (when: string) => {
      await expect(texts(page).first()).toBeVisible();
      await expectOnScreen(
        page,
        [send(page, 0), page.locator('.drawing'), ...(await texts(page).all())],
        when,
        screen,
      );
      expect((await toy(page).boundingBox())!.height, when).toBe(height);
    };
    for (const i of cases.keys()) {
      await send(page, i).tap();
      await check(`case ${i}`);
      for (const name of names) {
        await station(page, name).tap();
        await check(`case ${i}, ${name}`);
      }
      await page.getByRole('button', { name: 'close' }).tap();
      await check(`case ${i}, closed`);
    }
    expect(await scroll(page)).toBe(top);
    const cut = await toy(page)
      .locator('button, p, h3, small')
      .evaluateAll((all) =>
        all
          .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)
          .filter((e) => e.clientWidth > 1)
          .map((e) => e.textContent),
      );
    expect(cut).toEqual([]);
  });

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the five cases and the six stations can be read', async ({ page }) => {
    await page.goto('/how-i-work-with-ai/');
    await expect(page.locator('[data-tale^="case"]:visible')).toHaveCount(5);
    await expect(page.locator('[data-why]:visible')).toHaveCount(6);
    await expect(page.locator('#flow :is(.live, .controls, .traveller):visible')).toHaveCount(0);
  });
});

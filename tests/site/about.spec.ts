import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import data from '../../src/data/likes.json' with { type: 'json' };
import { expectOnScreen, scroll, toTop } from './screen';

const { likes, projects } = data;
const node = (page: Page, name: string) =>
  page.locator('#likes .graph').getByRole('button', { name, exact: true });
const detail = (page: Page) => page.locator('#likes article:visible');
const lit = (page: Page) => page.locator('#likes path.on:visible');

async function open(page: Page, route = '/about/') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(route);
  await page.evaluate(() => document.fonts.ready);
}

test('the date of Now comes from its file', async ({ page }) => {
  await open(page, '/now/');
  const [, date] = /^updated: (\S+)$/m.exec(readFileSync('content/now.md', 'utf8'))!;
  await expect(page.locator('main time')).toHaveAttribute('datetime', date!);
  await expect(page.locator('main time')).toContainText(date!.slice(0, 4));
});

test('contact: only what exists', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('link', { name: 'CV' })).toHaveCount(0);
  await expect(page.locator('a[href^="mailto:"]')).toBeVisible();
  await page.getByRole('link', { name: 'the full timeline' }).click();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeInViewport();
});

for (const route of ['/now/', '/about/'])
  test(`${route} asks nothing from Spotify until the button is pressed`, async ({ page }) => {
    const asked: string[] = [];
    await page.route(/spotify|scdn/, (request) => {
      asked.push(request.request().url());
      return request.fulfill({ contentType: 'text/html', body: '<p>player</p>' });
    });
    await open(page, route);
    const card = page.locator('.playlist');
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('link').hover();
    await page.waitForLoadState('networkidle');
    expect(asked).toEqual([]);
    const button = card.getByRole('button');
    // offsetTop leaves out the 4 px that a button rises under the pointer.
    const place = async () => [
      await scroll(page),
      (await card.boundingBox())!.y,
      await button.evaluate((e) => (e as HTMLElement).offsetTop),
    ];
    const height = async () => (await card.boundingBox())!.height;
    // Before, the card is only its text, its buttons and its padding.
    const small = await height();
    const actions = (await card.locator('.actions').boundingBox())!;
    const top = (await card.boundingBox())!.y;
    expect(small - (actions.y + actions.height - top)).toBeLessThan(24);
    const before = await place();

    await card.getByRole('button', { name: 'Load the player' }).click();
    await expect(card.locator('iframe')).toBeVisible();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toMatch(/^https:\/\/open\.spotify\.com\/embed\/playlist\/\w+$/);
    expect(await height()).toBeGreaterThan(small + 150);
    expect(await place(), 'nothing above the player moves').toEqual(before);

    await card.getByRole('button', { name: 'Close' }).click();
    await expect(card.locator('iframe')).toHaveCount(0);
    await expect(card).toContainText('Nothing loads from Spotify');
    expect(await height()).toBe(small);
    expect(asked).toHaveLength(1);
  });

test('each node lights its neighbours and shows its text, with links', async ({ page }) => {
  await open(page);
  for (const like of likes) {
    await node(page, like.name).click();
    await expect(detail(page)).toHaveCount(1);
    await expect(detail(page)).toContainText(like.text);
    await expect(detail(page).getByRole('link')).toHaveCount(like.projects.length);
    await expect(lit(page)).toHaveCount(like.projects.length);
  }
  for (const project of projects) {
    // With the keyboard.
    await node(page, project.name).focus();
    await page.keyboard.press('Enter');
    const near = likes.filter((like) => like.projects.includes(project.slug));
    await expect(detail(page)).toContainText(project.text);
    await expect(detail(page)).toContainText(`${near.length} thing`);
    await expect(lit(page)).toHaveCount(near.length);
    await expect(detail(page).getByRole('link')).toHaveAttribute(
      'href',
      `/projects/${project.slug}/`,
    );
  }
  await expect(page.getByRole('list', { name: 'as a list' }).getByRole('listitem')).toHaveCount(8);
});

for (const [width, screen] of [
  [390, 844],
  [360, 704],
] as const)
  test(`at ${width} × ${screen}, the graph and its text share the screen, and nothing jumps`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile);
    await page.setViewportSize({ width, height: screen });
    await open(page);
    const graph = page.locator('#likes .graph');
    await toTop(graph);
    const top = await scroll(page);
    const { height } = (await page.locator('#likes').boundingBox())!;
    for (const { name } of [...likes, ...projects]) {
      await node(page, name).tap();
      await expectOnScreen(page, [graph, detail(page)], name, screen);
      const links = detail(page).getByRole('link');
      await expectOnScreen(page, await links.all(), name, screen);
    }
    expect(await scroll(page)).toBe(top);
    expect((await page.locator('#likes').boundingBox())!.height).toBe(height);
  });

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every text of the graph can be read, and the player is a link', async ({ page }) => {
    await page.goto('/about/');
    await expect(detail(page)).toHaveCount(likes.length + projects.length);
    await expect(page.locator('.playlist').getByRole('button')).toHaveCount(0);
    await expect(page.locator('.playlist').getByRole('link')).toBeVisible();
  });
});

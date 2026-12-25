import { expect, type Locator, type Page } from '@playwright/test';

export const scroll = (page: Page) => page.evaluate(() => scrollY);
/** Leaves the top of a control right under the header. */
export const toTop = (one: Locator) =>
  one.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80));

/** Whole, under the header and above the end of the screen. */
export async function expectOnScreen(page: Page, all: Locator[], when: string, screen = 844) {
  const header = (await page.locator('header').first().boundingBox())!;
  for (const one of all) {
    const { y, height } = (await one.boundingBox())!;
    expect(y, `${when}: ${one}`).toBeGreaterThanOrEqual(header.y + header.height);
    expect(y + height, `${when}: ${one}`).toBeLessThanOrEqual(screen);
  }
}

/** Off screen a toy stops when the browser notices, which takes longer on a busy machine. From then on it stays still. */
export async function expectStops(moves: () => Promise<boolean>) {
  await expect.poll(moves, 'off screen').toBe(false);
  expect(await moves(), 'still off screen').toBe(false);
}

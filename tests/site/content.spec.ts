import { globSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { findForbidden } from '../../src/lib/forbidden';
import { routes } from './routes';

// Safari before 17.5 and Chrome before 123 lack light-dark(), and registered tokens would turn transparent.
test('the published CSS does not use light-dark()', () => {
  const files = globSync('dist/**/*.{css,html}').map((file) => ({
    file,
    text: readFileSync(file, 'utf8'),
  }));
  expect(files.some(({ text }) => text.includes('@property --bg'))).toBe(true);
  expect(files.filter(({ text }) => /light-dark\(/i.test(text)).map(({ file }) => file)).toEqual(
    [],
  );
});

for (const route of routes) {
  test(`${route} has no empty links or pending text`, async ({ request }) => {
    const response = await request.get(route);
    expect(response.status()).toBe(200);
    expect(findForbidden(await response.text())).toEqual([]);
  });

  test(`${route} asks nothing from other sites`, async ({ page, baseURL }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto(route, { waitUntil: 'networkidle' });
    expect(requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith('data:'))).toEqual(
      [],
    );
  });

  test(`${route} has no broken internal links`, async ({ page, baseURL }) => {
    await page.goto(route);
    const links = await page
      .locator('[href], [src]')
      .evaluateAll((elements) =>
        elements.map(
          (e) => new URL(e.getAttribute('href') ?? e.getAttribute('src')!, e.baseURI).href,
        ),
      );
    const internal = [...new Set(links)].filter((link) => new URL(link).origin === baseURL);
    for (const link of internal) {
      const response = await page.goto(link);
      expect.soft(response === null || response.ok(), link).toBe(true);
      const id = decodeURIComponent(new URL(link).hash.slice(1));
      if (id) await expect.soft(page.locator(`[id="${id}"]`), link).toHaveCount(1);
    }
  });
}

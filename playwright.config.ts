import { defineConfig, devices } from '@playwright/test';

const phones = { chromium: devices['Pixel 7'], webkit: devices['iPhone 15'] };

export default defineConfig({
  testDir: 'tests/site',
  forbidOnly: true,
  use: { baseURL: 'http://localhost:8080' },
  projects: [
    { name: 'content', testMatch: 'content.spec.ts' },
    ...Object.entries(phones).flatMap(([browser, phone]) =>
      [360, 390].map((width) => ({
        name: `${browser}-${width}`,
        testMatch: 'mobile.spec.ts',
        use: { ...phone, viewport: { width, height: 844 } },
      })),
    ),
  ],
});

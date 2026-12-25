import { defineConfig, devices } from '@playwright/test';

const phones = { chromium: devices['Pixel 7'], webkit: devices['iPhone 15'] };

export default defineConfig({
  testDir: 'tests/site',
  forbidOnly: true,
  timeout: 10_000,
  use: { baseURL: 'http://localhost:8080' },
  projects: [
    { name: 'content', testMatch: 'content.spec.ts' },
    ...['Desktop Chrome', 'Desktop Safari'].map((name) => ({
      name,
      testMatch: [
        'desktop.spec.ts',
        'projects.spec.ts',
        'sheet.spec.ts',
        'logo.spec.ts',
        'drills.spec.ts',
        'system-map.spec.ts',
        'evals-and-rules.spec.ts',
        'journey.spec.ts',
        'triage.spec.ts',
        'cutoff.spec.ts',
        'pause.spec.ts',
        'research.spec.ts',
        'about.spec.ts',
        'flow.spec.ts',
      ],
      use: devices[name]!,
    })),
    ...Object.entries(phones).map(([browser, phone]) => ({
      name: `${browser}-phone`,
      testMatch: [
        'phone.spec.ts',
        'projects.spec.ts',
        'sheet.spec.ts',
        'logo.spec.ts',
        'drills.spec.ts',
        'line-map.spec.ts',
        'evals-and-rules.spec.ts',
        'journey.spec.ts',
        'triage.spec.ts',
        'cutoff.spec.ts',
        'pause.spec.ts',
        'research.spec.ts',
        'about.spec.ts',
        'flow.spec.ts',
      ],
      use: { ...phone, viewport: { width: 390, height: 844 } },
    })),
    ...Object.entries(phones).flatMap(([browser, phone]) =>
      [360, 390].map((width) => ({
        name: `${browser}-${width}`,
        testMatch: 'mobile.spec.ts',
        use: { ...phone, viewport: { width, height: 844 } },
      })),
    ),
  ],
});

import { cpus } from 'node:os';
import { defineConfig, devices } from '@playwright/test';

const phones = { chromium: devices['Pixel 7'], webkit: devices['iPhone 15'] };

export default defineConfig({
  testDir: 'tests/site',
  forbidOnly: true,
  timeout: 10_000,
  // Half of the cores, as Playwright does by default, but never under 4: all the ones of a CI runner.
  fullyParallel: true,
  workers: Math.max(4, Math.floor(cpus().length / 2)),
  use: { baseURL: 'http://localhost:8080' },
  projects: [
    { name: 'content', testMatch: ['content.spec.ts', 'launch.spec.ts'] },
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
        'timeline.spec.ts',
        'toy.spec.ts',
        'base.spec.ts',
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
        'timeline.spec.ts',
        'toy.spec.ts',
        'base.spec.ts',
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

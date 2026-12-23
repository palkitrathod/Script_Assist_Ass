import { defineConfig, devices } from '@playwright/test';
import { selectedApps } from './config/apps';
import { requireEnv } from './config/env';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: selectedApps().map(([name, app]) => ({
    name: `${name}-${app.kind}`,
    // Restful-Booker wipes data and tokens every 10 minutes, which can land mid-test.
    // One local retry covers that; Playwright still reports the test as "flaky".
    ...(app.kind === 'api' && !isCI ? { retries: 1 } : {}),
    testMatch: app.testMatch.map((glob) => `**/${glob}`),
    use: {
      baseURL: requireEnv(app.baseURLEnv),
      ...(app.kind === 'ui'
        ? { ...devices['Desktop Chrome'], testIdAttribute: app.testIdAttribute }
        : { extraHTTPHeaders: { Accept: 'application/json' } }),
    },
  })),
});

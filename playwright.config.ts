import { defineConfig, devices, type Project } from '@playwright/test';
import { apps, selectedApps, type AppName } from './config/apps';
import { requireEnv } from './config/env';

const isCI = Boolean(process.env.CI);

/** Turns one entry of config/apps.ts into a Playwright project. */
function buildProject(name: AppName): Project {
  const app = apps[name];
  const project: Project = { name: `${name}-${app.kind}`, testMatch: app.testFiles };
  const baseURL = requireEnv(app.baseURLEnv);

  if (app.kind === 'ui') {
    project.use = {
      ...devices['Desktop Chrome'],
      baseURL,
      testIdAttribute: app.testIdAttribute,
    };
  } else {
    project.use = { baseURL, extraHTTPHeaders: { Accept: 'application/json' } };
    // Restful-Booker resets every 10 minutes, which can happen in the middle of a test.
    // One local retry covers that, and the report still shows the test as "flaky".
    if (!isCI) project.retries = 1;
  }

  return project;
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { open: 'never' }], ...(isCI ? [['github'] as const] : [])],
  use: {
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: selectedApps().map(buildProject),
});

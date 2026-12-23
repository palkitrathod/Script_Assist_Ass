// The list of apps under test. To add an app, add an entry here.

export type AppName = 'saucedemo' | 'todomvc' | 'restful-booker';

export interface AppConfig {
  kind: 'ui' | 'api';
  baseURLEnv: string; // environment variable that holds the base URL
  testFiles: string[]; // spec files for this app, inside tests/
  roles: string[]; // user types; passwords come from the environment
  tags: string[];
  testIdAttribute?: string; // HTML attribute used by getByTestId()
}

export const sauceRoles = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  slow: 'performance_glitch_user',
} as const;

export type SauceRole = (typeof sauceRoles)[keyof typeof sauceRoles];

export const apps: Record<AppName, AppConfig> = {
  saucedemo: {
    kind: 'ui',
    baseURLEnv: 'SAUCE_BASE_URL',
    testFiles: ['**/saucedemo/**/*.spec.ts', '**/triage/**/*.spec.ts'],
    roles: Object.values(sauceRoles),
    tags: ['@saucedemo'],
    testIdAttribute: 'data-test',
  },
  todomvc: {
    kind: 'ui',
    baseURLEnv: 'TODOMVC_BASE_URL',
    testFiles: ['**/todomvc/**/*.spec.ts'],
    roles: [],
    tags: ['@todomvc'],
    testIdAttribute: 'data-testid',
  },
  'restful-booker': {
    kind: 'api',
    baseURLEnv: 'BOOKER_BASE_URL',
    testFiles: ['**/restful-booker/**/*.spec.ts'],
    roles: ['admin'],
    tags: ['@restful-booker'],
  },
};

/** Every app, or only the one named in the APP environment variable. */
export function selectedApps(): AppName[] {
  const allNames = Object.keys(apps) as AppName[];
  const wanted = process.env.APP;
  if (!wanted) return allNames;

  const match = allNames.find((name) => name === wanted);
  if (!match) {
    throw new Error(`Unknown APP "${wanted}". Use one of: ${allNames.join(', ')}`);
  }
  return [match];
}

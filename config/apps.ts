export interface AppConfig {
  kind: 'ui' | 'api';
  /** Environment variable that holds the base URL. */
  baseURLEnv: string;
  /** Spec files that belong to this app, relative to tests/. */
  testMatch: string[];
  /** User names the app supports. Passwords come from the environment. */
  roles: readonly string[];
  /** Tags put on every describe block for this app. */
  tags: string[];
  testIdAttribute?: string;
}

export const apps = {
  saucedemo: {
    kind: 'ui',
    baseURLEnv: 'SAUCE_BASE_URL',
    testMatch: ['saucedemo/**/*.spec.ts', 'triage/**/*.spec.ts'],
    roles: ['standard_user', 'locked_out_user', 'problem_user', 'performance_glitch_user'],
    tags: ['@saucedemo'],
    testIdAttribute: 'data-test',
  },
  todomvc: {
    kind: 'ui',
    baseURLEnv: 'TODOMVC_BASE_URL',
    testMatch: ['todomvc/**/*.spec.ts'],
    roles: [],
    tags: ['@todomvc'],
    testIdAttribute: 'data-testid',
  },
  'restful-booker': {
    kind: 'api',
    baseURLEnv: 'BOOKER_BASE_URL',
    testMatch: ['restful-booker/**/*.spec.ts'],
    roles: ['admin'],
    tags: ['@restful-booker'],
  },
} satisfies Record<string, AppConfig>;

export type AppName = keyof typeof apps;
export type SauceRole = (typeof sauceRoles)[keyof typeof sauceRoles];

export const sauceRoles = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  slow: 'performance_glitch_user',
} as const;

function isAppName(value: string): value is AppName {
  return Object.hasOwn(apps, value);
}

/** All apps, or only the one named by APP. */
export function selectedApps(app = process.env.APP): [AppName, AppConfig][] {
  const names = Object.keys(apps).filter(isAppName);
  if (!app) return names.map((name) => [name, apps[name]]);
  if (!isAppName(app)) {
    throw new Error(`Unknown APP "${app}". Expected one of: ${names.join(', ')}`);
  }
  return [[app, apps[app]]];
}

import type { Browser, BrowserContext } from '@playwright/test';
import type { SauceRole } from '../config/apps';
import { requireEnv } from '../config/env';
import { CartPage } from '../pages/saucedemo/CartPage';
import { CheckoutPage } from '../pages/saucedemo/CheckoutPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { ProductPage } from '../pages/saucedemo/ProductPage';
import { test as base } from './base';

// A session is the cookies and local storage of a logged-in browser.
type Session = Awaited<ReturnType<BrowserContext['storageState']>>;
interface SavedSession {
  session: Session;
  createdAt: number;
}

// The site's login cookie lasts 10 minutes, so log in again after 8.
const SESSION_MAX_AGE_MS = 8 * 60_000;
// performance_glitch_user takes about 5s to load after login.
const LOGIN_TIMEOUT_MS = 20_000;

async function logIn(browser: Browser, baseURL: string, role: SauceRole): Promise<Session> {
  const context = await browser.newContext({ baseURL, storageState: undefined });
  try {
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(role, requireEnv('SAUCE_PASSWORD'));
    await new InventoryPage(page).sortSelect.waitFor({ timeout: LOGIN_TIMEOUT_MS });
    return await context.storageState();
  } finally {
    await context.close();
  }
}

interface PageFixtures {
  /** Use test.use({ role }) to start a test already logged in. */
  role: SauceRole | null;
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
}

// Shared by all tests in one worker.
interface WorkerFixtures {
  savedSessions: Map<SauceRole, SavedSession>;
}

export const test = base.extend<PageFixtures, WorkerFixtures>({
  savedSessions: [async ({}, use) => use(new Map()), { scope: 'worker' }],

  role: [null, { option: true }],

  // Playwright opens each test's browser with this session.
  storageState: async ({ role, savedSessions, browser, baseURL }, use) => {
    if (!role) {
      await use(undefined); // logged out
      return;
    }

    let saved = savedSessions.get(role);
    if (!saved || Date.now() - saved.createdAt > SESSION_MAX_AGE_MS) {
      saved = { session: await logIn(browser, baseURL!, role), createdAt: Date.now() };
      savedSessions.set(role, saved);
    }
    await use(saved.session);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

export { expect } from '@playwright/test';

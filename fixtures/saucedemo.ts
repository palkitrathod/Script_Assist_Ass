import { type Browser, type BrowserContextOptions } from '@playwright/test';
import type { SauceRole } from '../config/apps';
import { requireEnv } from '../config/env';
import { CartPage } from '../pages/saucedemo/CartPage';
import { CheckoutPage } from '../pages/saucedemo/CheckoutPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { ProductPage } from '../pages/saucedemo/ProductPage';
import { test as base } from './base';

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;

// Sauce Demo's session cookie lives for 10 minutes; log in again before it can expire.
const SESSION_MAX_AGE_MS = 8 * 60_000;
// performance_glitch_user needs about 5s to render after login.
const LOGIN_TIMEOUT_MS = 20_000;

async function logIn(browser: Browser, baseURL: string, role: SauceRole): Promise<StorageState> {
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

interface TestFixtures {
  /** Set with test.use({ role }) to start already logged in. null means logged out. */
  role: SauceRole | null;
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
}

interface WorkerFixtures {
  authState: (role: SauceRole) => Promise<StorageState>;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  authState: [
    async ({ browser }, use, workerInfo) => {
      const baseURL = workerInfo.project.use.baseURL;
      if (!baseURL) throw new Error('baseURL is not configured');
      const cache = new Map<SauceRole, { state: StorageState; createdAt: number }>();

      await use(async (role) => {
        const cached = cache.get(role);
        if (cached && Date.now() - cached.createdAt < SESSION_MAX_AGE_MS) return cached.state;
        const createdAt = Date.now();
        const state = await logIn(browser, baseURL, role);
        cache.set(role, { state, createdAt });
        return state;
      });
    },
    { scope: 'worker' },
  ],

  role: [null, { option: true }],

  storageState: async ({ role, authState }, use) => {
    await use(role ? await authState(role) : undefined);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

export { expect } from '@playwright/test';

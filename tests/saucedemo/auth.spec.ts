import { apps, sauceRoles } from '../../config/apps';
import { requireEnv } from '../../config/env';
import { expect, test } from '../../fixtures/saucedemo';
import { wrongPassword } from '../../test-data/invalid';

test.describe('Authentication', { tag: [...apps.saucedemo.tags] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'standard user can log in',
    { tag: ['@smoke', '@regression', '@standard_user'] },
    async ({ page, loginPage, inventoryPage }) => {
      await loginPage.login(sauceRoles.standard, requireEnv('SAUCE_PASSWORD'));

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(inventoryPage.header.title).toHaveText('Products');
      await expect(inventoryPage.products.items).toHaveCount(6);
    },
  );

  test(
    'wrong password is rejected',
    { tag: ['@regression', '@standard_user'] },
    async ({ page, loginPage }) => {
      await loginPage.login(sauceRoles.standard, wrongPassword());

      await expect(loginPage.error).toContainText('Username and password do not match');
      await expect(page).not.toHaveURL(/inventory/);
    },
  );

  test(
    'locked out user is refused',
    { tag: ['@regression', '@locked_out_user'] },
    async ({ page, loginPage }) => {
      await loginPage.login(sauceRoles.lockedOut, requireEnv('SAUCE_PASSWORD'));

      await expect(loginPage.error).toContainText('this user has been locked out');
      await expect(page).not.toHaveURL(/inventory/);
    },
  );

  test(
    'logged out visitor cannot open a protected page',
    { tag: ['@smoke', '@regression'] },
    async ({ page, loginPage }) => {
      await page.goto('/inventory.html');

      await expect(loginPage.error).toContainText(
        "You can only access '/inventory.html' when you are logged in",
      );
      await expect(loginPage.loginButton).toBeVisible();
    },
  );
});

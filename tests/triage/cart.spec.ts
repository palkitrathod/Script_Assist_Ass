/** Corrected version of the flaky spec reviewed in docs/TRIAGE.md. */
import { apps, sauceRoles } from '../../config/apps';
import { expect, test } from '../../fixtures/saucedemo';
import { products } from '../../test-data/products';
import { formatPrice } from '../../utils/price';

test.describe('Triage: cart', { tag: [...apps.saucedemo.tags, '@standard_user'] }, () => {
  test.use({ role: sauceRoles.standard });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test(
    'adding an item updates the cart count',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await inventoryPage.products.add(products.backpack.name);

      await expect(inventoryPage.header.cartBadge).toHaveText('1');
    },
  );

  test(
    'cart shows the correct price and leads to checkout',
    { tag: '@regression' },
    async ({ page, inventoryPage, cartPage }) => {
      // Builds its own cart instead of relying on the test above.
      await inventoryPage.products.add(products.backpack.name);
      await cartPage.goto();

      await expect(cartPage.products.priceOf(products.backpack.name)).toHaveText(
        formatPrice(products.backpack.price),
      );
      await cartPage.checkout();
      await expect(page).toHaveURL(/checkout-step-one/);
    },
  );
});

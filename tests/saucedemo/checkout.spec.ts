import { apps, sauceRoles } from '../../config/apps';
import { expect, test } from '../../fixtures/saucedemo';
import { buildCustomer } from '../../test-data/customers';
import { products } from '../../test-data/products';
import { formatPrice, parsePrice } from '../../utils/price';

test.describe('Checkout', { tag: [...apps.saucedemo.tags, '@standard_user'] }, () => {
  test.use({ role: sauceRoles.standard });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test(
    'completes a purchase end to end',
    { tag: ['@smoke', '@regression'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      const basket = [products.backpack, products.bikeLight];
      const itemTotal = basket.reduce((sum, p) => sum + p.price, 0);

      await inventoryPage.products.add(...basket.map((p) => p.name));
      await inventoryPage.header.cartLink.click();
      await expect(cartPage.products.names).toHaveText(basket.map((p) => p.name));

      await cartPage.checkout();
      await checkoutPage.fillCustomer(buildCustomer());
      await checkoutPage.continue();

      await expect(checkoutPage.subtotal).toHaveText(`Item total: ${formatPrice(itemTotal)}`);
      const tax = parsePrice(await checkoutPage.tax.innerText());
      await expect(checkoutPage.total).toHaveText(`Total: ${formatPrice(itemTotal + tax)}`);

      await checkoutPage.finish();
      await expect(checkoutPage.confirmation).toHaveText('Thank you for your order!');
      await expect(checkoutPage.header.cartBadge).toBeHidden();
    },
  );

  test(
    'blocks checkout when the postal code is missing',
    { tag: '@regression' },
    async ({ page, checkoutPage }) => {
      await checkoutPage.goto();
      await checkoutPage.fillCustomer(buildCustomer({ postalCode: '' }));
      await checkoutPage.continue();

      await expect(checkoutPage.error).toContainText('Postal Code is required');
      await expect(page).toHaveURL(/checkout-step-one/);
    },
  );
});

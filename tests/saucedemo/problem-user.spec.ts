/**
 * Known defects for problem_user.
 *
 * Each test states the CORRECT behaviour and is marked test.fail(), so the suite stays green
 * while the bug exists. When a bug is fixed its test reports "expected to fail, but passed":
 * remove the test.fail() line then. Note that test.fail() accepts any failure, so read the
 * trace if you suspect one of these is failing for a different reason.
 */
import { apps, sauceRoles } from '../../config/apps';
import { expect, test } from '../../fixtures/saucedemo';
import { buildCustomer } from '../../test-data/customers';
import { catalog, pricesAscending, products } from '../../test-data/products';
import { formatPrice } from '../../utils/price';

// The defects are deterministic, so there is no point waiting long for them.
const BUG_TIMEOUT_MS = 2_000;

test.describe(
  'Problem user defects',
  { tag: [...apps.saucedemo.tags, '@problem_user', '@regression'] },
  () => {
    test.use({ role: sauceRoles.problem });

    test.beforeEach(async ({ inventoryPage }) => {
      await inventoryPage.goto();
      await expect(inventoryPage.products.items).toHaveCount(catalog.length);
    });

    test('BUG-1: every product shows its own image', async ({ inventoryPage }) => {
      test.fail(true, 'All six products show the same "not found" image');

      const sources = await inventoryPage.images.evaluateAll((images) =>
        images.map((image) => image.getAttribute('src')),
      );
      expect(new Set(sources).size).toBe(catalog.length);
    });

    test('BUG-2: sorting by price reorders the list', async ({ inventoryPage }) => {
      test.fail(true, 'The sort dropdown has no effect');

      await inventoryPage.sortBy('lohi');
      await expect(inventoryPage.products.prices).toHaveText(pricesAscending.map(formatPrice), {
        timeout: BUG_TIMEOUT_MS,
      });
    });

    test('BUG-3: every product can be added to the cart', async ({ inventoryPage }) => {
      test.fail(true, 'Only some "Add to cart" buttons work');

      await inventoryPage.products.add(...catalog.map((p) => p.name));
      await expect(inventoryPage.header.cartBadge).toHaveText(String(catalog.length), {
        timeout: BUG_TIMEOUT_MS,
      });
    });

    test('BUG-4: an added product can be removed', async ({ inventoryPage }) => {
      test.fail(true, '"Remove" does nothing on the inventory page');

      await inventoryPage.products.add(products.backpack.name);
      await inventoryPage.products.remove(products.backpack.name);
      await expect(inventoryPage.header.cartBadge).toBeHidden({ timeout: BUG_TIMEOUT_MS });
    });

    test('BUG-5: a product link opens that product', async ({ inventoryPage, productPage }) => {
      test.fail(true, 'Product links open a different item');

      await inventoryPage.openProduct(products.backpack.name);
      await expect(productPage.backButton).toBeVisible();
      await expect(productPage.name).toHaveText(products.backpack.name, {
        timeout: BUG_TIMEOUT_MS,
      });
    });

    test('BUG-6: checkout keeps first and last name apart', async ({ checkoutPage }) => {
      test.fail(true, 'Typing a last name overwrites the first name, so checkout is impossible');

      const customer = buildCustomer();
      await checkoutPage.goto();
      await checkoutPage.fillCustomer(customer);
      await expect(checkoutPage.firstName).toHaveValue(customer.firstName, {
        timeout: BUG_TIMEOUT_MS,
      });
      await expect(checkoutPage.lastName).toHaveValue(customer.lastName, {
        timeout: BUG_TIMEOUT_MS,
      });
    });
  },
);

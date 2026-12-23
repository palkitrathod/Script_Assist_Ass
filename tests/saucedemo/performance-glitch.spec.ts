import { apps, sauceRoles } from '../../config/apps';
import { expect, test } from '../../fixtures/saucedemo';
import { pricesAscending } from '../../test-data/products';
import { formatPrice } from '../../utils/price';

// The app blocks for about 5s for this user, which is right at the default expect timeout.
const SLOW_RENDER_TIMEOUT_MS = 15_000;

test.describe('Slow user', { tag: [...apps.saucedemo.tags, '@performance_glitch_user'] }, () => {
  test.use({ role: sauceRoles.slow });

  test(
    'can browse and sort despite slow responses',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      test.slow(); // this test only; global timeouts stay as they are

      await inventoryPage.goto();
      await expect(inventoryPage.products.items).toHaveCount(6, {
        timeout: SLOW_RENDER_TIMEOUT_MS,
      });

      await inventoryPage.sortBy('lohi');
      await expect(inventoryPage.products.prices).toHaveText(pricesAscending.map(formatPrice), {
        timeout: SLOW_RENDER_TIMEOUT_MS,
      });
    },
  );
});

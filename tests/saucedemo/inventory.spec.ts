import { apps, sauceRoles } from '../../config/apps';
import { expect, test } from '../../fixtures/saucedemo';
import { namesAscending, pricesAscending, products } from '../../test-data/products';
import { formatPrice } from '../../utils/price';

test.describe('Inventory', { tag: [...apps.saucedemo.tags, '@standard_user'] }, () => {
  test.use({ role: sauceRoles.standard });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('sorts by name and by price', { tag: '@regression' }, async ({ inventoryPage }) => {
    const { names, prices } = inventoryPage.products;

    await inventoryPage.sortBy('za');
    await expect(names).toHaveText([...namesAscending].reverse());

    await inventoryPage.sortBy('az');
    await expect(names).toHaveText(namesAscending);

    await inventoryPage.sortBy('lohi');
    await expect(prices).toHaveText(pricesAscending.map(formatPrice));

    await inventoryPage.sortBy('hilo');
    await expect(prices).toHaveText([...pricesAscending].reverse().map(formatPrice));
  });

  test(
    'adds and removes items, keeping the cart badge in step',
    { tag: ['@smoke', '@regression'] },
    async ({ inventoryPage }) => {
      const { header, products: list } = inventoryPage;

      await list.add(products.backpack.name, products.bikeLight.name);
      await expect(header.cartBadge).toHaveText('2');

      await list.remove(products.backpack.name);
      await expect(header.cartBadge).toHaveText('1');
      await expect(list.addButton(products.backpack.name)).toBeVisible();

      await list.remove(products.bikeLight.name);
      await expect(header.cartBadge).toBeHidden();
    },
  );
});

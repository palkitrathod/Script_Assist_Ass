import type { Locator, Page } from '@playwright/test';

/** Rows of products, shared by the inventory and cart pages. */
export class ProductList {
  readonly items: Locator;
  readonly names: Locator;
  readonly prices: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.names = page.getByTestId('inventory-item-name');
    this.prices = page.getByTestId('inventory-item-price');
  }

  item(name: string): Locator {
    return this.items.filter({ has: this.page.getByText(name, { exact: true }) });
  }

  priceOf(name: string): Locator {
    return this.item(name).getByTestId('inventory-item-price');
  }

  addButton(name: string): Locator {
    return this.item(name).getByRole('button', { name: 'Add to cart' });
  }

  removeButton(name: string): Locator {
    return this.item(name).getByRole('button', { name: 'Remove' });
  }

  async add(...names: string[]): Promise<void> {
    for (const name of names) await this.addButton(name).click();
  }

  async remove(name: string): Promise<void> {
    await this.removeButton(name).click();
  }
}

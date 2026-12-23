import type { Locator, Page } from '@playwright/test';
import { Header } from './Header';
import { ProductList } from './ProductList';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly header: Header;
  readonly products: ProductList;
  readonly sortSelect: Locator;
  readonly images: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.products = new ProductList(page);
    this.sortSelect = page.getByRole('combobox', { name: 'Sort products' });
    this.images = this.products.items.getByRole('img');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async openProduct(name: string): Promise<void> {
    await this.products.names.filter({ hasText: name }).click();
  }
}

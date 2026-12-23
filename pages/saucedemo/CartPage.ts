import type { Locator, Page } from '@playwright/test';
import { Header } from './Header';
import { ProductList } from './ProductList';

export class CartPage {
  readonly header: Header;
  readonly products: ProductList;
  readonly checkoutButton: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.products = new ProductList(page);
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/cart.html');
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}

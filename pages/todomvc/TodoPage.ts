import type { Locator, Page } from '@playwright/test';

export type TodoFilter = 'All' | 'Active' | 'Completed';

export class TodoPage {
  readonly input: Locator;
  readonly items: Locator;
  readonly titles: Locator;
  readonly count: Locator;

  constructor(private readonly page: Page) {
    this.input = page.getByRole('textbox', { name: 'What needs to be done?' });
    this.items = page.getByTestId('todo-item');
    this.titles = page.getByTestId('todo-title');
    this.count = page.getByTestId('todo-count');
  }

  async goto(): Promise<void> {
    await this.page.goto('./');
  }

  async add(...titles: string[]): Promise<void> {
    for (const title of titles) {
      await this.input.fill(title);
      await this.input.press('Enter');
    }
  }

  item(title: string): Locator {
    return this.items.filter({ has: this.page.getByText(title, { exact: true }) });
  }

  toggle(title: string): Locator {
    return this.item(title).getByRole('checkbox', { name: 'Toggle Todo' });
  }

  async rename(title: string, newTitle: string): Promise<void> {
    const row = this.item(title);
    await row.getByTestId('todo-title').dblclick();
    // The row stops matching by text while editing, so locate the edit box on the page.
    const editBox = this.page.getByRole('textbox', { name: 'Edit' });
    await editBox.fill(newTitle);
    await editBox.press('Enter');
  }

  async delete(title: string): Promise<void> {
    await this.item(title).hover();
    await this.item(title).getByRole('button', { name: 'Delete' }).click();
  }

  async filterBy(filter: TodoFilter): Promise<void> {
    await this.page.getByRole('link', { name: filter, exact: true }).click();
  }
}

import { apps } from '../../config/apps';
import { expect, test } from '../../fixtures/todomvc';
import { buildTodoTitle } from '../../test-data/todos';

test.describe('TodoMVC', { tag: [...apps.todomvc.tags] }, () => {
  test('adds todos and counts them', { tag: ['@smoke', '@regression'] }, async ({ todoPage }) => {
    const titles = [buildTodoTitle(), buildTodoTitle()];

    await todoPage.add(...titles);

    await expect(todoPage.titles).toHaveText(titles);
    await expect(todoPage.count).toHaveText('2 items left');
  });

  test('filters active and completed todos', { tag: '@regression' }, async ({ todoPage }) => {
    const done = buildTodoTitle();
    const open = buildTodoTitle();
    await todoPage.add(done, open);
    await todoPage.toggle(done).check();
    await expect(todoPage.count).toHaveText('1 item left');

    await todoPage.filterBy('Active');
    await expect(todoPage.titles).toHaveText([open]);

    await todoPage.filterBy('Completed');
    await expect(todoPage.titles).toHaveText([done]);
  });

  test('renames and deletes a todo', { tag: '@regression' }, async ({ todoPage }) => {
    const original = buildTodoTitle();
    const other = buildTodoTitle();
    const renamed = buildTodoTitle();
    await todoPage.add(original, other);

    await todoPage.rename(original, renamed);
    await expect(todoPage.titles).toHaveText([renamed, other]);

    await todoPage.delete(other);
    await expect(todoPage.titles).toHaveText([renamed]);
  });

  test('keeps todos after a reload', { tag: '@regression' }, async ({ page, todoPage }) => {
    const title = buildTodoTitle();
    await todoPage.add(title);
    await todoPage.toggle(title).check();

    await page.reload();

    await expect(todoPage.titles).toHaveText([title]);
    await expect(todoPage.toggle(title)).toBeChecked();
  });
});

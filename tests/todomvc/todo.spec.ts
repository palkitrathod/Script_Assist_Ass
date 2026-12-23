import { apps } from '../../config/apps';
import { expect, test } from '../../fixtures/todomvc';
import { buildTodoTitles } from '../../test-data/todos';

test.describe('TodoMVC', { tag: [...apps.todomvc.tags] }, () => {
  test('adds todos and counts them', { tag: ['@smoke', '@regression'] }, async ({ todoPage }) => {
    const titles = buildTodoTitles(2);

    await todoPage.add(...titles);

    await expect(todoPage.titles).toHaveText(titles);
    await expect(todoPage.count).toHaveText('2 items left');
  });

  test('filters active and completed todos', { tag: '@regression' }, async ({ todoPage }) => {
    const [done, open] = buildTodoTitles(2) as [string, string];
    await todoPage.add(done, open);
    await todoPage.toggle(done).check();
    await expect(todoPage.count).toHaveText('1 item left');

    await todoPage.filterBy('Active');
    await expect(todoPage.titles).toHaveText([open]);

    await todoPage.filterBy('Completed');
    await expect(todoPage.titles).toHaveText([done]);
  });

  test('renames and deletes a todo', { tag: '@regression' }, async ({ todoPage }) => {
    const [original, other, renamed] = buildTodoTitles(3) as [string, string, string];
    await todoPage.add(original, other);

    await todoPage.rename(original, renamed);
    await expect(todoPage.titles).toHaveText([renamed, other]);

    await todoPage.delete(other);
    await expect(todoPage.titles).toHaveText([renamed]);
  });

  test('keeps todos after a reload', { tag: '@regression' }, async ({ page, todoPage }) => {
    const [title] = buildTodoTitles(1) as [string];
    await todoPage.add(title);
    await todoPage.toggle(title).check();

    await page.reload();

    await expect(todoPage.titles).toHaveText([title]);
    await expect(todoPage.toggle(title)).toBeChecked();
  });
});

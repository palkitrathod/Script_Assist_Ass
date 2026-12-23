import { apps } from '../../config/apps';
import { expect, test } from '../../fixtures/todomvc';

test.describe('TodoMVC', { tag: [...apps.todomvc.tags] }, () => {
  test('adds todos and counts them', { tag: ['@smoke', '@regression'] }, async ({ todoPage }) => {
    await todoPage.add('Write tests', 'Review PR');

    await expect(todoPage.titles).toHaveText(['Write tests', 'Review PR']);
    await expect(todoPage.count).toHaveText('2 items left');
  });

  test('filters active and completed todos', { tag: '@regression' }, async ({ todoPage }) => {
    await todoPage.add('Write tests', 'Review PR');
    await todoPage.toggle('Write tests').check();
    await expect(todoPage.count).toHaveText('1 item left');

    await todoPage.filterBy('Active');
    await expect(todoPage.titles).toHaveText(['Review PR']);

    await todoPage.filterBy('Completed');
    await expect(todoPage.titles).toHaveText(['Write tests']);
  });

  test('renames and deletes a todo', { tag: '@regression' }, async ({ todoPage }) => {
    await todoPage.add('Wrte tests', 'Review PR');

    await todoPage.rename('Wrte tests', 'Write tests');
    await expect(todoPage.titles).toHaveText(['Write tests', 'Review PR']);

    await todoPage.delete('Review PR');
    await expect(todoPage.titles).toHaveText(['Write tests']);
  });

  test('keeps todos after a reload', { tag: '@regression' }, async ({ page, todoPage }) => {
    await todoPage.add('Write tests');
    await todoPage.toggle('Write tests').check();

    await page.reload();

    await expect(todoPage.titles).toHaveText(['Write tests']);
    await expect(todoPage.toggle('Write tests')).toBeChecked();
  });
});

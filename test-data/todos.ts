import { faker } from '@faker-js/faker';

/** Distinct titles, so locating a todo by its text is never ambiguous. */
export function buildTodoTitles(count: number): string[] {
  return faker.helpers.uniqueArray(
    () => `${faker.hacker.verb()} the ${faker.hacker.adjective()} ${faker.hacker.noun()}`,
    count,
  );
}

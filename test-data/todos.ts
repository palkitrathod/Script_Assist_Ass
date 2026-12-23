import { faker } from '@faker-js/faker';

/** A random title. The suffix keeps two titles in one test from ever matching. */
export function buildTodoTitle(): string {
  return `${faker.hacker.verb()} the ${faker.hacker.noun()} ${faker.string.alphanumeric(4)}`;
}

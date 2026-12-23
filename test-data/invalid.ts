import { faker } from '@faker-js/faker';

/** Well-formed values that no account or session actually has. */
export const wrongPassword = (): string => faker.internet.password({ length: 16 });
export const invalidToken = (): string => faker.string.alphanumeric(15);

import { randomInt } from 'node:crypto';
import { faker } from '@faker-js/faker';
import { test as base } from '@playwright/test';

/**
 * Root of every app fixture. Seeds Faker per test and records the seed in the report,
 * so a failure can be replayed with FAKER_SEED=<seed>.
 */
export const test = base.extend<{ fakerSeed: number }>({
  fakerSeed: [
    async ({}, use, testInfo) => {
      const seed = Number(process.env.FAKER_SEED ?? randomInt(1_000_000_000));
      faker.seed(seed);
      testInfo.annotations.push({ type: 'faker-seed', description: String(seed) });
      await use(seed);
    },
    { auto: true },
  ],
});

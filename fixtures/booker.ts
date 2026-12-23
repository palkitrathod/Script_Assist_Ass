import { expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import { test as base } from './base';
import { createToken, TestBookings } from './TestBookings';

// The free hosting puts the service to sleep, so the first call can be slow.
const WAKE_TIMEOUT_MS = 60_000;

interface ApiFixtures {
  client: BookingClient; // not logged in
  token: string;
  authClient: BookingClient; // logged in
  bookings: TestBookings; // test data, deleted after each test
}

export const test = base.extend<ApiFixtures, { wakeService: void }>({
  // Runs once per worker, before the first test.
  wakeService: [
    async ({ playwright }, use, workerInfo) => {
      const request = await playwright.request.newContext({
        baseURL: workerInfo.project.use.baseURL,
      });
      const client = new BookingClient(request);

      await expect
        .poll(async () => (await client.ping().catch(() => undefined))?.status(), {
          timeout: WAKE_TIMEOUT_MS,
        })
        .toBe(201);

      await request.dispose();
      await use();
    },
    { scope: 'worker', auto: true, timeout: WAKE_TIMEOUT_MS + 30_000 },
  ],

  client: async ({ request }, use) => use(new BookingClient(request)),

  // A new token for each test, because a service reset cancels old ones.
  token: async ({ client }, use) => use(await createToken(client)),

  authClient: async ({ client, token }, use) => use(client.withToken(token)),

  bookings: async ({ client }, use) => {
    const bookings = new TestBookings(client);
    await use(bookings);
    await bookings.deleteAll(); // runs even when the test fails
  },
});

export { expect };

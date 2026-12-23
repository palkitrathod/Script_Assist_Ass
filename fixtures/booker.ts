import { expect, type APIResponse } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import {
  createdBookingSchema,
  tokenSchema,
  type Booking,
  type CreatedBooking,
} from '../api/schemas';
import { requireEnv } from '../config/env';
import { buildBooking } from '../test-data/bookings';
import { test as base } from './base';

// The hosted service sleeps when idle and can take a while to wake.
const WAKE_TIMEOUT_MS = 60_000;

export interface Bookings {
  /** Creates a booking that is deleted after the test. */
  create(overrides?: Partial<Booking>): Promise<CreatedBooking>;
  /** Registers a booking created some other way for cleanup. */
  track(id: number): void;
  /** For negative tests: cleans up if the API wrongly accepted the payload. */
  trackIfCreated(response: APIResponse): Promise<void>;
}

interface TestFixtures {
  /** Unauthenticated client. */
  client: BookingClient;
  /** Client holding a valid token. */
  authClient: BookingClient;
  token: string;
  bookings: Bookings;
}

async function createToken(client: BookingClient): Promise<string> {
  const response = await client.auth(requireEnv('BOOKER_USERNAME'), requireEnv('BOOKER_PASSWORD'));
  return tokenSchema.parse(await response.json()).token;
}

export const test = base.extend<TestFixtures, { serviceAwake: void }>({
  serviceAwake: [
    async ({ playwright }, use, workerInfo) => {
      const request = await playwright.request.newContext({
        baseURL: workerInfo.project.use.baseURL,
      });
      const client = new BookingClient(request);

      await expect
        .poll(async () => (await client.ping().catch(() => undefined))?.status(), {
          message: 'Restful-Booker did not wake up',
          timeout: WAKE_TIMEOUT_MS,
        })
        .toBe(201);

      await request.dispose();
      await use();
    },
    { scope: 'worker', auto: true, timeout: WAKE_TIMEOUT_MS + 30_000 },
  ],

  // A token per test: the service's periodic reset invalidates earlier tokens.
  token: async ({ client }, use) => use(await createToken(client)),

  client: async ({ request }, use) => use(new BookingClient(request)),

  authClient: async ({ client, token }, use) => use(client.withToken(token)),

  bookings: async ({ client }, use) => {
    const ids: number[] = [];

    // Everything after use() runs whether the test passed or failed.
    await use({
      async create(overrides) {
        const response = await client.create(buildBooking(overrides));
        expect(response.status(), 'test data setup: create booking').toBe(200);
        const created = createdBookingSchema.parse(await response.json());
        ids.push(created.bookingid);
        return created;
      },
      track: (id) => void ids.push(id),
      async trackIfCreated(response) {
        if (!response.ok()) return;
        const { bookingid } = (await response.json()) as { bookingid: number };
        ids.push(bookingid);
      },
    });

    if (ids.length === 0) return;
    // Authenticate again: a token from before the test may have been wiped by a reset.
    const cleaner = client.withToken(await createToken(client));
    const failures: string[] = [];
    for (const id of ids) {
      const status = (await cleaner.delete(id)).status();
      // 201 = deleted now, 405 = already gone (deleted by the test or wiped by a reset).
      if (status !== 201 && status !== 405) failures.push(`booking ${id}: HTTP ${status}`);
    }
    expect(failures, 'test data cleanup').toEqual([]);
  },
});

export { expect };

import { expect, test as base, type APIResponse } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import {
  createdBookingSchema,
  tokenSchema,
  type Booking,
  type CreatedBooking,
} from '../api/schemas';
import { requireEnv } from '../config/env';
import { buildBooking } from '../test-data/bookings';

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
  bookings: Bookings;
}

export const test = base.extend<TestFixtures, { token: string }>({
  token: [
    async ({ playwright }, use, workerInfo) => {
      const request = await playwright.request.newContext({
        baseURL: workerInfo.project.use.baseURL,
        extraHTTPHeaders: workerInfo.project.use.extraHTTPHeaders,
      });
      const client = new BookingClient(request);

      await expect
        .poll(async () => (await client.ping().catch(() => undefined))?.status(), {
          message: 'Restful-Booker did not wake up',
          timeout: WAKE_TIMEOUT_MS,
        })
        .toBe(201);

      const response = await client.auth(
        requireEnv('BOOKER_USERNAME'),
        requireEnv('BOOKER_PASSWORD'),
      );
      const { token } = tokenSchema.parse(await response.json());
      await request.dispose();
      await use(token);
    },
    { scope: 'worker', timeout: WAKE_TIMEOUT_MS + 30_000 },
  ],

  client: async ({ request }, use) => use(new BookingClient(request)),

  authClient: async ({ client, token }, use) => use(client.withToken(token)),

  bookings: async ({ client, authClient }, use) => {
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

    const failures: string[] = [];
    for (const id of ids) {
      const status = (await authClient.delete(id)).status();
      // 201 = deleted now, 405 = the test had already deleted it.
      if (status !== 201 && status !== 405) failures.push(`booking ${id}: HTTP ${status}`);
    }
    expect(failures, 'test data cleanup').toEqual([]);
  },
});

export { expect };

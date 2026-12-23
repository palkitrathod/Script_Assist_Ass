import { expect, type APIResponse } from '@playwright/test';
import type { BookingClient } from '../api/BookingClient';
import {
  createdBookingSchema,
  tokenSchema,
  type Booking,
  type CreatedBooking,
} from '../api/schemas';
import { requireEnv } from '../config/env';
import { buildBooking } from '../test-data/bookings';

export async function createToken(client: BookingClient): Promise<string> {
  const response = await client.auth(requireEnv('BOOKER_USERNAME'), requireEnv('BOOKER_PASSWORD'));
  return tokenSchema.parse(await response.json()).token;
}

/** Remembers the bookings a test creates, so they can all be deleted afterwards. */
export class TestBookings {
  private readonly ids: number[] = [];

  constructor(private readonly client: BookingClient) {}

  async create(overrides?: Partial<Booking>): Promise<CreatedBooking> {
    const response = await this.client.create(buildBooking(overrides));
    expect(response.status(), 'test data setup: create booking').toBe(200);

    const created = createdBookingSchema.parse(await response.json());
    this.track(created.bookingid);
    return created;
  }

  /** Use for a booking the test created itself. */
  track(id: number): void {
    this.ids.push(id);
  }

  /** For negative tests: cleans up if the API wrongly accepted bad data. */
  async trackIfCreated(response: APIResponse): Promise<void> {
    if (!response.ok()) return;
    const body = (await response.json()) as { bookingid: number };
    this.track(body.bookingid);
  }

  async deleteAll(): Promise<void> {
    if (this.ids.length === 0) return;

    // Log in again: a service reset may have cancelled the earlier token.
    const cleaner = this.client.withToken(await createToken(this.client));
    const failures: string[] = [];

    for (const id of this.ids) {
      const status = (await cleaner.delete(id)).status();
      // 201 = deleted now. 405 = already gone.
      if (status !== 201 && status !== 405) failures.push(`booking ${id}: HTTP ${status}`);
    }
    expect(failures, 'test data cleanup').toEqual([]);
  }
}

import { randomUUID } from 'node:crypto';
import type { Booking } from '../api/schemas';

/** A valid booking with a unique surname, so parallel runs never collide. */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Qa',
    lastname: `Auto-${randomUUID().slice(0, 8)}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2030-01-10', checkout: '2030-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

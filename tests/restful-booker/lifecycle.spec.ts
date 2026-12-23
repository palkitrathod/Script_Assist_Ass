import { faker } from '@faker-js/faker';
import { bookingSchema, createdBookingSchema } from '../../api/schemas';
import { apps } from '../../config/apps';
import { expect, test } from '../../fixtures/booker';
import { buildBooking } from '../../test-data/bookings';

test.describe('Booking lifecycle', { tag: [...apps['restful-booker'].tags] }, () => {
  test('creates a booking', { tag: ['@smoke', '@regression'] }, async ({ client, bookings }) => {
    const payload = buildBooking();

    const response = await client.create(payload);

    expect(response.status()).toBe(200);
    const created = createdBookingSchema.parse(await response.json());
    bookings.track(created.bookingid);
    expect(created.booking).toEqual(payload);
  });

  test('reads a booking', { tag: ['@smoke', '@regression'] }, async ({ client, bookings }) => {
    const { bookingid, booking } = await bookings.create();

    const response = await client.get(bookingid);

    expect(response.status()).toBe(200);
    expect(bookingSchema.parse(await response.json())).toEqual(booking);
  });

  test(
    'replaces a booking with PUT',
    { tag: '@regression' },
    async ({ client, authClient, bookings }) => {
      const { bookingid } = await bookings.create();
      const replacement = buildBooking();

      const response = await authClient.update(bookingid, replacement);

      expect(response.status()).toBe(200);
      expect(bookingSchema.parse(await response.json())).toEqual(replacement);
      expect(await (await client.get(bookingid)).json()).toEqual(replacement);
    },
  );

  test(
    'changes only the given fields with PATCH',
    { tag: '@regression' },
    async ({ client, authClient, bookings }) => {
      const { bookingid, booking } = await bookings.create();
      const changes = {
        firstname: `${booking.firstname}-${faker.string.alpha(4)}`,
        depositpaid: !booking.depositpaid,
      };

      const response = await authClient.patch(bookingid, changes);

      expect(response.status()).toBe(200);
      const expected = { ...booking, ...changes };
      expect(bookingSchema.parse(await response.json())).toEqual(expected);
      expect(await (await client.get(bookingid)).json()).toEqual(expected);
    },
  );

  test('deletes a booking', { tag: '@regression' }, async ({ client, authClient, bookings }) => {
    const { bookingid } = await bookings.create();

    const response = await authClient.delete(bookingid);

    expect(response.status()).toBe(201); // the API's documented success code for DELETE
    expect((await client.get(bookingid)).status()).toBe(404);
  });
});

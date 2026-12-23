import { faker } from '@faker-js/faker';
import { authErrorSchema, createdBookingSchema } from '../../api/schemas';
import { apps } from '../../config/apps';
import { requireEnv } from '../../config/env';
import { expect, test } from '../../fixtures/booker';
import { buildBooking } from '../../test-data/bookings';
import { invalidToken, wrongPassword } from '../../test-data/invalid';

const MISSING_ID = 999_999_999;

test.describe(
  'Booking negative cases',
  { tag: [...apps['restful-booker'].tags, '@regression'] },
  () => {
    test('wrong password returns no token', async ({ client }) => {
      const response = await client.auth(requireEnv('BOOKER_USERNAME'), wrongPassword());

      // Quirk: the API answers 200, not 401.
      expect(response.status()).toBe(200);
      expect(authErrorSchema.parse(await response.json()).reason).toBe('Bad credentials');
    });

    test(
      'an invalid token cannot change or delete a booking',
      { tag: '@smoke' },
      async ({ client, bookings }) => {
        const { bookingid, booking } = await bookings.create();
        const intruder = client.withToken(invalidToken());

        expect((await intruder.update(bookingid, buildBooking())).status()).toBe(403);
        expect(
          (await intruder.patch(bookingid, { firstname: faker.person.firstName() })).status(),
        ).toBe(403);
        expect((await intruder.delete(bookingid)).status()).toBe(403);
        expect(await (await client.get(bookingid)).json()).toEqual(booking);
      },
    );

    test('a request without a token is refused', async ({ client, bookings }) => {
      const { bookingid } = await bookings.create();

      expect((await client.delete(bookingid)).status()).toBe(403);
    });

    test('malformed JSON is rejected', async ({ client }) => {
      const response = await client.create(Buffer.from('{"firstname":'));

      expect(response.status()).toBe(400);
    });

    test('a payload missing required fields is rejected', async ({ client }) => {
      const response = await client.create({ firstname: faker.person.firstName() });

      // Defect: should be 400 with a message; the API crashes with 500.
      expect(response.status()).toBe(500);
    });

    test('a payload with wrong field types is rejected', async ({ client, bookings }) => {
      test.fail(true, 'Defect: the API accepts it and stores totalprice null and a broken date');

      const response = await client.create({
        ...buildBooking(),
        totalprice: 'abc',
        bookingdates: { checkin: 'not-a-date', checkout: '2030-01-15' },
      });
      await bookings.trackIfCreated(response);

      expect(response.status()).toBe(400);
      expect(createdBookingSchema.safeParse(await response.json()).success).toBe(false);
    });

    test('reading a non-existent ID returns 404', async ({ client }) => {
      expect((await client.get(MISSING_ID)).status()).toBe(404);
    });

    test('changing a non-existent ID is refused', async ({ authClient }) => {
      // Quirk: the API answers 405 rather than 404.
      expect((await authClient.update(MISSING_ID, buildBooking())).status()).toBe(405);
      expect((await authClient.delete(MISSING_ID)).status()).toBe(405);
    });
  },
);

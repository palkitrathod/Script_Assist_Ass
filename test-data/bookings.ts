import { faker } from '@faker-js/faker';
import type { Booking } from '../api/schemas';

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  // A fixed window keeps dates reproducible for a given seed.
  const checkin = faker.date.between({ from: '2030-01-01', to: '2030-11-30' });
  const checkout = faker.date.soon({ days: 14, refDate: checkin });

  return {
    firstname: faker.person.firstName(),
    lastname: faker.person.lastName(),
    totalprice: faker.number.int({ min: 50, max: 2000 }),
    depositpaid: faker.datatype.boolean(),
    bookingdates: { checkin: toIsoDate(checkin), checkout: toIsoDate(checkout) },
    additionalneeds: faker.helpers.arrayElement(['Breakfast', 'Late checkout', 'Extra pillows']),
    ...overrides,
  };
}

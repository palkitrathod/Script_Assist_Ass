import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './schemas';

export class BookingClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** A copy of this client that authenticates with the given token. */
  withToken(token: string): BookingClient {
    return new BookingClient(this.request, token);
  }

  ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }

  auth(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }

  /** Accepts unknown so negative tests can send invalid payloads. */
  create(payload: unknown): Promise<APIResponse> {
    return this.request.post('/booking', {
      headers: { 'Content-Type': 'application/json' },
      data: payload,
    });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  update(id: number, booking: Booking): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { headers: this.authHeaders(), data: booking });
  }

  patch(id: number, changes: Partial<Booking>): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { headers: this.authHeaders(), data: changes });
  }

  delete(id: number): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: this.authHeaders() });
  }

  private authHeaders(): Record<string, string> {
    return this.token ? { Cookie: `token=${this.token}` } : {};
  }
}

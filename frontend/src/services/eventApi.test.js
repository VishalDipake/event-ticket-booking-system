import { beforeEach, describe, expect, it, vi } from 'vitest';

import apiClient from './apiClient';
import { eventApi } from './eventApi';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('eventApi admin methods', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates events with POST /events and the supplied payload', () => {
    const payload = { name: 'Jazz Night' };
    eventApi.create(payload);
    expect(apiClient.post).toHaveBeenCalledWith('/events', payload);
  });

  it('updates events with PATCH /events/:id and only the supplied fields', () => {
    const updates = { name: 'Updated Jazz Night' };
    eventApi.update('event-1', updates);
    expect(apiClient.patch).toHaveBeenCalledWith('/events/event-1', updates);
  });

  it('deletes events using DELETE /events/:id without reading a response body', async () => {
    apiClient.delete.mockResolvedValueOnce({ status: 204 });
    await expect(eventApi.remove('event-1')).resolves.toEqual({ status: 204 });
    expect(apiClient.delete).toHaveBeenCalledWith('/events/event-1');
  });

  it('adds seats with POST /events/:id/add-seats and the required body', () => {
    const details = { seats: 5 };
    eventApi.addSeats('event-1', details);
    expect(apiClient.post).toHaveBeenCalledWith('/events/event-1/add-seats', details);
  });
});

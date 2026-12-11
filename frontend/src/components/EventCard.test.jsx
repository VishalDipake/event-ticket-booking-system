import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import EventCard from './EventCard';

const baseEvent = { id: 'event-1', name: 'Jazz at Sunset', code: 'JAZZ-2027', category: 'Music', venue: 'Riverside Hall', date: '2027-07-18T18:30:00.000Z', ticketPrice: 49.99, availableSeats: 3 };

describe('EventCard booking eligibility', () => {
  it('enables booking for an upcoming event with available seats', () => {
    render(<EventCard event={baseEvent} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /book jazz at sunset/i })).toBeEnabled();
  });

  it.each([{ availableSeats: 0 }, { date: '2020-01-01T12:00:00.000Z' }])('disables booking for unavailable events', (overrides) => {
    render(<EventCard event={{ ...baseEvent, ...overrides }} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /book jazz at sunset/i })).toBeDisabled();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import BookingDialog from './BookingDialog';
import { eventApi } from '../services/eventApi';

vi.mock('../services/eventApi', () => ({ eventApi: { book: vi.fn() } }));

const event = { id: 'event-1', name: 'Jazz at Sunset', venue: 'Riverside Hall', date: '2027-07-18T18:30:00.000Z', ticketPrice: 49.99, availableSeats: 3 };

describe('BookingDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('opens with event details, calculates totals, and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<BookingDialog event={event} onBooked={vi.fn()} onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: /book jazz at sunset/i })).toBeInTheDocument();
    expect(screen.getAllByText('$49.99')).toHaveLength(2);
    await user.clear(screen.getByLabelText('Ticket quantity'));
    await user.type(screen.getByLabelText('Ticket quantity'), '2');
    expect(screen.getByText('$99.98')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it.each(['0', '-1', '1.5', '4'])('rejects invalid quantities: %s', async (quantity) => {
    const user = userEvent.setup();
    render(<BookingDialog event={event} onBooked={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByLabelText('Ticket quantity');
    await user.clear(input);
    await user.type(input, quantity);
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(eventApi.book).not.toHaveBeenCalled();
  });

  it('submits once and reports success through its callback', async () => {
    const user = userEvent.setup();
    const onBooked = vi.fn();
    let resolveBooking;
    eventApi.book.mockImplementation(() => new Promise((resolve) => { resolveBooking = resolve; }));
    render(<BookingDialog event={event} onBooked={onBooked} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(eventApi.book).toHaveBeenCalledWith('event-1', { tickets: 1 });
    expect(screen.getByRole('button', { name: 'Booking…' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Booking…' }));
    expect(eventApi.book).toHaveBeenCalledTimes(1);
    resolveBooking({ data: { booking: { id: 'booking-1' } } });
    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(1));
  });

  it('shows backend booking errors without closing', async () => {
    const user = userEvent.setup();
    eventApi.book.mockRejectedValueOnce(new Error('Not enough seats are available.'));
    render(<BookingDialog event={event} onBooked={vi.fn()} onClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Not enough seats are available.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

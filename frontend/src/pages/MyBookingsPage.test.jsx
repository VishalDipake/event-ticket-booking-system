import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

import MyBookingsPage from './MyBookingsPage';
import { bookingApi } from '../services/bookingApi';

vi.mock('../services/bookingApi', () => ({ bookingApi: { mine: vi.fn(), cancel: vi.fn() } }));

const confirmed = {
  id: 'booking-1', tickets: 2, ticketPrice: 49.99, totalPrice: 99.98, bookingDate: '2027-06-01T10:00:00.000Z', status: 'confirmed',
  event: { id: 'event-1', name: 'Jazz at Sunset', venue: 'Riverside Hall', date: '2027-07-18T18:30:00.000Z' },
};

const cancelled = { ...confirmed, id: 'booking-2', status: 'cancelled' };
const started = { ...confirmed, id: 'booking-3', event: { ...confirmed.event, date: '2020-01-01T12:00:00.000Z' } };

describe('MyBookingsPage', () => {
  beforeEach(() => vi.clearAllMocks());
  const renderPage = () => render(<MemoryRouter><MyBookingsPage /></MemoryRouter>);

  it('loads and displays booking details and status from the API', async () => {
    bookingApi.mine.mockResolvedValueOnce({ data: { bookings: [confirmed, cancelled] } });
    renderPage();
    expect(screen.getByText('Loading bookings')).toBeInTheDocument();
    expect(await screen.findAllByText('Jazz at Sunset')).toHaveLength(2);
    expect(screen.getAllByText('Riverside Hall')).toHaveLength(2);
    expect(screen.getAllByText('2 tickets')).toHaveLength(2);
    expect(screen.getAllByText('$49.99')).toHaveLength(2);
    expect(screen.getAllByText('$99.98')).toHaveLength(2);
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('shows an empty state when no bookings are returned', async () => {
    bookingApi.mine.mockResolvedValueOnce({ data: { bookings: [] } });
    renderPage();
    expect(await screen.findByText('You do not have any bookings yet.')).toBeInTheDocument();
  });

  it('shows an error and retries the history request', async () => {
    const user = userEvent.setup();
    bookingApi.mine.mockRejectedValueOnce(new Error('Could not load bookings.')).mockResolvedValueOnce({ data: { bookings: [confirmed] } });
    renderPage();
    expect(await screen.findByText('Could not load bookings.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Jazz at Sunset')).toBeInTheDocument();
    expect(bookingApi.mine).toHaveBeenCalledTimes(2);
  });

  it('requires confirmation before cancelling and refreshes visible history on success', async () => {
    const user = userEvent.setup();
    bookingApi.mine.mockResolvedValueOnce({ data: { bookings: [confirmed] } }).mockResolvedValueOnce({ data: { bookings: [{ ...confirmed, status: 'cancelled' }] } });
    bookingApi.cancel.mockResolvedValueOnce({ data: { booking: { ...confirmed, status: 'cancelled' } } });
    renderPage();
    expect(await screen.findByText('Jazz at Sunset')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog', { name: /cancel booking for jazz at sunset/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }));
    expect(bookingApi.cancel).toHaveBeenCalledWith('booking-1');
    expect(await screen.findByText('Booking cancelled.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Cancelled')).toBeInTheDocument());
  });

  it('shows cancellation API errors and prevents duplicate cancellation submissions', async () => {
    const user = userEvent.setup();
    let rejectCancellation;
    bookingApi.mine.mockResolvedValueOnce({ data: { bookings: [confirmed] } });
    bookingApi.cancel.mockImplementation(() => new Promise((resolve, reject) => { rejectCancellation = reject; }));
    renderPage();
    await screen.findByText('Jazz at Sunset');
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }));
    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancelling…' }));
    expect(bookingApi.cancel).toHaveBeenCalledTimes(1);
    rejectCancellation(new Error('Booking has already been cancelled.'));
    expect(await screen.findByText('Booking has already been cancelled.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('does not offer active cancellation for cancelled or started bookings', async () => {
    bookingApi.mine.mockResolvedValueOnce({ data: { bookings: [cancelled, started] } });
    renderPage();
    expect(await screen.findAllByText('Jazz at Sunset')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});

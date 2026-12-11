import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';

import { AuthContext } from '../context/AuthContext';
import EventsPage from './EventsPage';
import { eventApi } from '../services/eventApi';

vi.mock('../services/eventApi', () => ({ eventApi: { list: vi.fn(), search: vi.fn(), book: vi.fn() } }));

const event = { id: 'event-1', name: 'Jazz at Sunset', code: 'JAZZ-2027', category: 'Music', venue: 'Riverside Hall', date: '2027-07-18T18:30:00.000Z', ticketPrice: 49.99, availableSeats: 3 };
const authValue = { isLoading: false, error: null, logout: vi.fn() };

function renderEvents(user) {
  return render(
    <AuthContext.Provider value={{ ...authValue, user }}>
      <MemoryRouter initialEntries={['/events']}>
        <Routes><Route path="/events" element={<EventsPage />} /><Route path="/login" element={<p>Login page</p>} /></Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('EventsPage booking entry', () => {
  beforeEach(() => vi.clearAllMocks());

  it('redirects unauthenticated users to login when they click Book', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } });
    renderEvents(null);
    await screen.findByText('Jazz at Sunset');
    await user.click(screen.getByRole('button', { name: /book jazz at sunset/i }));
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('refreshes event availability after a successful booking', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } }).mockResolvedValueOnce({ data: { events: [{ ...event, availableSeats: 2 }] } });
    eventApi.book.mockResolvedValueOnce({ data: { booking: { id: 'booking-1' } } });
    renderEvents({ id: 'user-1', role: 'user' });
    await screen.findByText('3 seats available');
    await user.click(screen.getByRole('button', { name: /book jazz at sunset/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Booking confirmed. Event availability has been refreshed.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('2 seats available')).toBeInTheDocument());
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

import EventsPage from './EventsPage';
import { eventApi } from '../services/eventApi';
import { AuthContext } from '../context/AuthContext';

vi.mock('../services/eventApi', () => ({ eventApi: { list: vi.fn(), search: vi.fn() } }));

const event = {
  id: 'event-1',
  name: 'Jazz at Sunset',
  code: 'JAZZ-2027',
  category: 'Music',
  venue: 'Riverside Hall',
  date: '2027-07-18T18:30:00.000Z',
  ticketPrice: 49.99,
  availableSeats: 12,
};

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () => render(<AuthContext.Provider value={{ user: null, isLoading: false, error: null, logout: vi.fn() }}><MemoryRouter><EventsPage /></MemoryRouter></AuthContext.Provider>);

  it('shows a loading state then renders upcoming events returned by the API', async () => {
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } });

    renderPage();

    expect(screen.getByText('Loading events')).toBeInTheDocument();
    expect(await screen.findByText('Jazz at Sunset')).toBeInTheDocument();
    expect(screen.getByText('JAZZ-2027')).toBeInTheDocument();
    expect(screen.getByText('12 seats available')).toBeInTheDocument();
  });

  it('shows an empty state when the API returns no events', async () => {
    eventApi.list.mockResolvedValueOnce({ data: { events: [] } });

    renderPage();

    expect(await screen.findByText('No upcoming events found.')).toBeInTheDocument();
  });

  it('shows an error instead of crashing when the listing response has no events array', async () => {
    eventApi.list.mockResolvedValueOnce({ data: {} });

    renderPage();

    expect(await screen.findByText('The events service returned an invalid response.')).toBeInTheDocument();
    expect(screen.queryByText('No upcoming events found.')).not.toBeInTheDocument();
  });

  it('shows an API error and retries the listing', async () => {
    const user = userEvent.setup();
    eventApi.list.mockRejectedValueOnce(new Error('Service unavailable')).mockResolvedValueOnce({ data: { events: [event] } });

    renderPage();

    expect(await screen.findByText('Service unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Jazz at Sunset')).toBeInTheDocument();
    expect(eventApi.list).toHaveBeenCalledTimes(2);
  });

  it('debounces name searches and sends the exact backend query key', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } });
    eventApi.search.mockResolvedValueOnce({ data: { events: [event] } });

    renderPage();
    await screen.findByText('Jazz at Sunset');
    await user.type(screen.getByLabelText('Search by name'), 'jazz');

    await waitFor(() => expect(eventApi.search).toHaveBeenCalledWith({ name: 'jazz' }), { timeout: 1200 });
  });

  it('handles an invalid search response with the same error state as listing', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } });
    eventApi.search.mockResolvedValueOnce({ data: {} });

    renderPage();
    await screen.findByText('Jazz at Sunset');
    await user.type(screen.getByLabelText('Search by name'), 'jazz');

    expect(await screen.findByText('The events service returned an invalid response.')).toBeInTheDocument();
    expect(screen.queryByText('Jazz at Sunset')).not.toBeInTheDocument();
  });

  it('sends category, date, and price filters to the search endpoint and clears them', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValue({ data: { events: [event] } });
    eventApi.search.mockResolvedValue({ data: { events: [event] } });

    renderPage();
    await screen.findByText('Jazz at Sunset');
    await user.type(screen.getByLabelText('Category'), 'Music');
    await user.type(screen.getByLabelText('From date'), '2027-07-01');
    await user.type(screen.getByLabelText('To date'), '2027-07-31');
    await user.type(screen.getByLabelText('Minimum price'), '20');
    await user.type(screen.getByLabelText('Maximum price'), '60');

    await waitFor(() => expect(eventApi.search).toHaveBeenLastCalledWith({ category: 'Music', fromDate: '2027-07-01', toDate: '2027-07-31', minPrice: '20', maxPrice: '60' }), { timeout: 1600 });
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(eventApi.list).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText('Category')).toHaveValue('');
  });
});

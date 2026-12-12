import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminDashboardPage from './AdminDashboardPage';
import { eventApi } from '../services/eventApi';

vi.mock('../services/eventApi', () => ({
  eventApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const futureDate = (days = 10) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const localInputDate = (days = 10) => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
};
const event = {
  id: 'event-1',
  name: 'Jazz at Sunset',
  code: 'JAZZ-2027',
  date: futureDate(),
  venue: 'Riverside Hall',
  category: 'Music',
  description: 'Live jazz.',
  ticketPrice: 49.99,
  totalSeats: 100,
  availableSeats: 80,
};

function renderPage() {
  return render(<MemoryRouter><AdminDashboardPage /></MemoryRouter>);
}

function fillCreateForm(overrides = {}) {
  const values = {
    Name: overrides.name || 'Indie Night',
    Code: overrides.code || 'INDIE-2027',
    Venue: overrides.venue || 'Main Hall',
    Category: overrides.category || 'Music',
    'Cover image URL': overrides.coverImage || 'https://images.example.test/event.jpg',
    'Full address': overrides.address || '10 Main Street',
    City: overrides.city || 'Austin',
    'Google Maps URL': overrides.mapUrl || 'https://maps.example.test/event',
    'Start time': overrides.startTime || '19:30',
    'End time': overrides.endTime || '22:00',
    'Ticket price': overrides.ticketPrice || '35.5',
    'Total seats': overrides.totalSeats || '120',
    Organizer: overrides.organizerName || 'Event Co.',
    'Short description': overrides.shortDescription || 'A night of live music.',
    'Detailed description': overrides.detailedDescription || 'Join us for an evening of performances.',
    Description: overrides.description || 'An upcoming live music event.',
  };
  Object.entries(values).forEach(([label, value]) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  });
  fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: overrides.date || localInputDate() } });
}

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventApi.list.mockResolvedValue({ data: { events: [event] } });
  });

  it('shows loading and then renders upcoming events and the create action', async () => {
    let resolveList;
    eventApi.list.mockImplementationOnce(() => new Promise((resolve) => { resolveList = resolve; }));
    renderPage();

    expect(screen.getByText('Loading events')).toBeInTheDocument();
    resolveList({ data: { events: [event] } });

    expect(await screen.findByText('Jazz at Sunset')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Event' })).toBeInTheDocument();
  });

  it('shows the empty state and retries a failed event listing', async () => {
    const user = userEvent.setup();
    eventApi.list.mockRejectedValueOnce(new Error('Events unavailable')).mockResolvedValueOnce({ data: { events: [] } });
    renderPage();

    expect(await screen.findByText('Events unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No upcoming events found.')).toBeInTheDocument();
    expect(eventApi.list).toHaveBeenCalledTimes(2);
  });

  it('creates an event, shows success, and reloads the list', async () => {
    const user = userEvent.setup();
    const formDate = localInputDate();
    eventApi.list.mockResolvedValue({ data: { events: [] } });
    eventApi.create.mockResolvedValueOnce({ data: { event } });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Create Event' }));
    fillCreateForm({ date: formDate });
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    await screen.findByText('Event created.');
    expect(eventApi.create).toHaveBeenCalledWith({
      name: 'Indie Night',
      code: 'INDIE-2027',
      date: new Date(formDate).toISOString(),
      venue: 'Main Hall',
      category: 'Music',
      coverImage: 'https://images.example.test/event.jpg',
      address: '10 Main Street',
      city: 'Austin',
      mapUrl: 'https://maps.example.test/event',
      startTime: '19:30',
      endTime: '22:00',
      ticketPrice: 35.5,
      totalSeats: 120,
      availableSeats: 120,
      organizerName: 'Event Co.',
      shortDescription: 'A night of live music.',
      detailedDescription: 'Join us for an evening of performances.',
      description: 'An upcoming live music event.',
    });
    await waitFor(() => expect(eventApi.list).toHaveBeenCalledTimes(2));
  });

  it('validates event fields locally and preserves values after a create API error', async () => {
    const user = userEvent.setup();
    const formDate = localInputDate();
    const formValues = {
      name: 'Indie Night',
      code: 'INDIE-2027',
      date: formDate,
      venue: 'Main Hall',
      category: 'Music',
      coverImage: 'https://images.example.test/event.jpg',
      address: '10 Main Street',
      city: 'Austin',
      mapUrl: 'https://maps.example.test/event',
      startTime: '19:30',
      endTime: '22:00',
      ticketPrice: '35.5',
      totalSeats: '120',
      organizerName: 'Event Co.',
      shortDescription: 'A night of live music.',
      detailedDescription: 'Join us for an evening of performances.',
      description: 'An upcoming live music event.',
    };
    eventApi.list.mockResolvedValue({ data: { events: [] } });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Create Event' }));
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(eventApi.create).not.toHaveBeenCalled();

    fillCreateForm(formValues);
    eventApi.create.mockRejectedValueOnce(new Error('Event code is already registered.'));
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByText('Event code is already registered.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue(formValues.name);
    expect(screen.getByLabelText('Code')).toHaveValue(formValues.code);
    expect(screen.getByLabelText('Date and time')).toHaveValue(formValues.date);
    expect(screen.getByLabelText('Venue')).toHaveValue(formValues.venue);
    expect(screen.getByLabelText('Category')).toHaveValue(formValues.category);
    expect(screen.getByLabelText('Cover image URL')).toHaveValue(formValues.coverImage);
    expect(screen.getByLabelText('Full address')).toHaveValue(formValues.address);
    expect(screen.getByLabelText('City')).toHaveValue(formValues.city);
    expect(screen.getByLabelText('Google Maps URL')).toHaveValue(formValues.mapUrl);
    expect(screen.getByLabelText('Start time')).toHaveValue(formValues.startTime);
    expect(screen.getByLabelText('End time')).toHaveValue(formValues.endTime);
    expect(screen.getByLabelText('Ticket price')).toHaveValue(35.5);
    expect(screen.getByLabelText('Total seats')).toHaveValue(120);
    expect(screen.getByLabelText('Organizer')).toHaveValue(formValues.organizerName);
    expect(screen.getByLabelText('Short description')).toHaveValue(formValues.shortDescription);
    expect(screen.getByLabelText('Detailed description')).toHaveValue(formValues.detailedDescription);
    expect(screen.getByLabelText('Description')).toHaveValue(formValues.description);
  });

  it('edits an event using only changed fields', async () => {
    const user = userEvent.setup();
    eventApi.update.mockResolvedValueOnce({ data: { event: { ...event, name: 'Updated Jazz' } } });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Edit Jazz at Sunset' }));
    const name = screen.getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Updated Jazz');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Event updated.')).toBeInTheDocument();
    expect(eventApi.update).toHaveBeenCalledWith('event-1', { name: 'Updated Jazz' });
  });

  it('updates total capacity without sending or editing available seat counts', async () => {
    const user = userEvent.setup();
    eventApi.update.mockResolvedValueOnce({ data: { event } });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Edit Jazz at Sunset' }));
    await user.clear(screen.getByLabelText('Total seats'));
    await user.type(screen.getByLabelText('Total seats'), '90');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Event updated.')).toBeInTheDocument();
    expect(eventApi.update).toHaveBeenCalledWith('event-1', { totalSeats: 90 });
  });

  it('rejects reducing total seats below the number already booked', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Edit Jazz at Sunset' }));
    await user.clear(screen.getByLabelText('Total seats'));
    await user.type(screen.getByLabelText('Total seats'), '15');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Total seats cannot be lower than booked seats.')).toBeInTheDocument();
    expect(eventApi.update).not.toHaveBeenCalled();
  });

  it('requires delete confirmation and handles the empty 204 response', async () => {
    const user = userEvent.setup();
    eventApi.list.mockResolvedValueOnce({ data: { events: [event] } }).mockResolvedValueOnce({ data: { events: [] } });
    eventApi.remove.mockResolvedValueOnce(undefined);
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Delete Jazz at Sunset' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(eventApi.remove).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete Jazz at Sunset' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(eventApi.remove).toHaveBeenCalledWith('event-1');
    expect(await screen.findByText('Event deleted.')).toBeInTheDocument();
    expect(await screen.findByText('No upcoming events found.')).toBeInTheDocument();
  });

  it('adds a positive integer number of seats and rejects invalid quantities', async () => {
    const user = userEvent.setup();
    eventApi.addSeats.mockResolvedValueOnce({ data: { event } });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Add seats to Jazz at Sunset' }));
    await user.type(screen.getByLabelText('Seats to add'), '5');
    await user.click(screen.getByRole('button', { name: 'Add seats' }));
    expect(eventApi.addSeats).toHaveBeenCalledWith('event-1', { seats: 5 });
    expect(await screen.findByText('Seats added.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add seats to Jazz at Sunset' }));
    await user.type(screen.getByLabelText('Seats to add'), '1.5');
    await user.click(screen.getByRole('button', { name: 'Add seats' }));
    expect(await screen.findByText('Seats must be a positive integer.')).toBeInTheDocument();
    expect(eventApi.addSeats).toHaveBeenCalledTimes(1);
  });

  it('prevents duplicate create submissions while the request is pending', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    eventApi.list.mockResolvedValue({ data: { events: [] } });
    eventApi.create.mockImplementationOnce(() => new Promise((resolve) => { resolveCreate = resolve; }));
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Create Event' }));
    fillCreateForm();
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Saving…' }));
    expect(eventApi.create).toHaveBeenCalledTimes(1);

    resolveCreate({ data: { event } });
    expect(await screen.findByText('Event created.')).toBeInTheDocument();
  });
});

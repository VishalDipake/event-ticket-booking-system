import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BookingDialog from '../components/BookingDialog';
import EventCard from '../components/EventCard';
import EventFilters from '../components/EventFilters';
import LoadingSpinner from '../components/LoadingSpinner';
import RequestError from '../components/RequestError';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import useAuth from '../hooks/useAuth';

const emptyFilters = { name: '', venue: '', city: '', category: '', fromDate: '', toDate: '', minPrice: '', maxPrice: '' };

function eventsFromResponse(response) {
  const events = response?.data?.events;
  if (!Array.isArray(events)) {
    throw new Error('The events service returned an invalid response.');
  }
  return events;
}

function EventsPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [bookingEvent, setBookingEvent] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const query = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')), [filters]);
  const hasFilters = Object.keys(query).length > 0;

  useEffect(() => {
    const validationError = (query.fromDate && query.toDate && query.fromDate > query.toDate && 'To date must be on or after from date.')
      || ((query.minPrice && Number(query.minPrice) < 0) || (query.maxPrice && Number(query.maxPrice) < 0) ? 'Ticket prices cannot be negative.' : null)
      || (query.minPrice && query.maxPrice && Number(query.minPrice) > Number(query.maxPrice) ? 'Maximum price must be at least the minimum price.' : null);
    if (validationError) { setError(validationError); setEvents([]); setIsLoading(false); return undefined; }

    let isCurrent = true;
    const fetchEvents = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = hasFilters ? await eventApi.search(query) : await eventApi.list();
        const eventList = eventsFromResponse(response);
        if (isCurrent) setEvents(eventList);
      } catch (requestError) {
        if (isCurrent) { setEvents([]); setError(apiErrorMessage(requestError)); }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    const timer = hasFilters ? setTimeout(fetchEvents, 350) : null;
    if (!timer) fetchEvents();
    return () => { isCurrent = false; if (timer) clearTimeout(timer); };
  }, [hasFilters, query, retry]);

  const beginBooking = (event) => {
    if (!user) { navigate('/login', { state: { from: location } }); return; }
    setBookingSuccess(null);
    setBookingEvent(event);
  };
  const bookingCompleted = () => { setBookingEvent(null); setBookingSuccess('Booking confirmed. Event availability has been refreshed.'); setRetry((value) => value + 1); };

  return <div className="space-y-6"><section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Explore</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Upcoming events</h1><p className="mt-2 text-slate-600">Find your next experience, then visit <Link className="font-semibold text-indigo-700" to="/bookings">My Bookings</Link> to manage reservations.</p></div></section>{bookingSuccess && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">{bookingSuccess}</div>}<EventFilters disabled={isLoading} filters={filters} onChange={setFilters} onClear={() => setFilters(emptyFilters)} />{error && <div className="space-y-3"><RequestError message={error} /><button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" onClick={() => setRetry((value) => value + 1)} type="button">Retry</button></div>}{isLoading ? <LoadingSpinner label="Loading events" /> : !error && events.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">No upcoming events found.</div> : !error && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((event) => <EventCard event={event} key={event.id} onBook={beginBooking} />)}</div>}{bookingEvent && <BookingDialog event={bookingEvent} onBooked={bookingCompleted} onClose={() => setBookingEvent(null)} />}</div>;
}
export default EventsPage;

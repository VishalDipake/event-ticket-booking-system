import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BookingDialog from '../components/BookingDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import RequestError from '../components/RequestError';
import useAuth from '../hooks/useAuth';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';

function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let current = true;
    eventApi.get(id)
      .then((response) => { if (current) setEvent(response.data.event); })
      .catch((requestError) => { if (current) setError(apiErrorMessage(requestError)); })
      .finally(() => { if (current) setIsLoading(false); });
    return () => { current = false; };
  }, [id]);

  const beginBooking = () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setBookingOpen(true);
  };

  if (isLoading) return <LoadingSpinner label="Loading event" />;
  if (error) return <RequestError message={error} />;
  if (!event) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">Event not found.</div>;

  const soldOut = event.availableSeats === 0;
  const almostFull = !soldOut && event.availableSeats <= Math.max(1, Math.ceil(event.totalSeats * 0.1));
  const hasStarted = new Date(event.date) <= new Date();
  const eligible = event.status === 'PUBLISHED' && !soldOut && !hasStarted;
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date(event.date));
  const time = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(event.date));
  const price = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(event.ticketPrice);

  return (
    <div className="space-y-6">
      {success && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {event.coverImage ? <img alt="" className="h-72 w-full object-cover sm:h-96" src={event.coverImage} /> : <div className="h-72 bg-slate-200 sm:h-96" />}
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_320px]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{event.category}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">{event.name}</h1>
            <p className="mt-4 whitespace-pre-line text-slate-700">{event.detailedDescription || event.description || event.shortDescription}</p>
            <dl className="mt-8 grid gap-5 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Venue</dt><dd className="mt-1 font-semibold">{event.venue}</dd></div>
              <div><dt className="text-slate-500">City</dt><dd className="mt-1 font-semibold">{event.city || 'Not specified'}</dd></div>
              <div><dt className="text-slate-500">Address</dt><dd className="mt-1 font-semibold">{event.address || event.location || event.venue}</dd></div>
              <div><dt className="text-slate-500">Organizer</dt><dd className="mt-1 font-semibold">{event.organizerName || 'Not specified'}</dd></div>
              <div><dt className="text-slate-500">Date</dt><dd className="mt-1 font-semibold">{date}</dd></div>
              <div><dt className="text-slate-500">Time</dt><dd className="mt-1 font-semibold">{event.startTime || time}{event.endTime ? ` - ${event.endTime}` : ''}</dd></div>
            </dl>
            {event.mapUrl && <a className="mt-6 inline-block text-sm font-semibold text-indigo-700 hover:underline" href={event.mapUrl} rel="noreferrer" target="_blank">View location on map</a>}
          </div>
          <aside className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm text-slate-500">Ticket price</p>
            <p className="mt-1 text-2xl font-bold">{price}</p>
            <div className="mt-5 flex justify-between text-sm"><span>Capacity</span><strong>{event.totalSeats}</strong></div>
            <div className="mt-2 flex justify-between text-sm"><span>Remaining</span><strong>{event.availableSeats}</strong></div>
            <p className={`mt-4 rounded-md px-3 py-2 text-sm font-semibold ${soldOut ? 'bg-red-100 text-red-700' : almostFull ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{soldOut ? 'Sold out' : hasStarted ? 'Event unavailable' : almostFull ? 'Almost full' : 'Available'}</p>
            {eligible && <button className="mt-4 w-full rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500" onClick={beginBooking} type="button">Book tickets</button>}
          </aside>
        </div>
      </article>
      {bookingOpen && <BookingDialog event={event} onBooked={() => { setBookingOpen(false); setSuccess('Booking confirmed.'); eventApi.get(id).then((response) => setEvent(response.data.event)); }} onClose={() => setBookingOpen(false)} />}
    </div>
  );
}

export default EventDetailsPage;

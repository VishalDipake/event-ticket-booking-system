function BookingCard({ booking, onCancel }) {
  const event = booking.event;
  const eventStarted = !event || new Date(event.date) <= new Date();
  const canCancel = booking.status === 'confirmed' && !eventStarted;
  const date = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Unavailable';
  const price = (value) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
  const cancelled = booking.status === 'cancelled';

  return <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{cancelled ? 'Cancelled booking' : 'Confirmed booking'}</p><h2 className="mt-1 text-xl font-bold">{event?.name || 'Event details unavailable'}</h2><p className="mt-1 text-sm text-slate-600">{event?.venue || 'Venue unavailable'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${cancelled ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-700'}`}>{cancelled ? 'Cancelled' : 'Confirmed'}</span></div><dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Event date & time</dt><dd className="mt-1 font-medium">{date(event?.date)}</dd></div><div><dt className="text-slate-500">Booked on</dt><dd className="mt-1 font-medium">{date(booking.bookingDate)}</dd></div><div><dt className="text-slate-500">Tickets</dt><dd className="mt-1 font-medium">{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</dd></div><div><dt className="text-slate-500">Price at booking</dt><dd className="mt-1 font-medium">{price(booking.ticketPrice)}</dd></div><div><dt className="text-slate-500">Total paid</dt><dd className="mt-1 font-semibold">{price(booking.totalPrice)}</dd></div></dl>{canCancel && <button aria-label={`Cancel booking for ${event.name}`} className="mt-5 rounded-md border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => onCancel(booking)} type="button">Cancel booking</button>}</article>;
}

export default BookingCard;

function EventCard({ event, onBook }) {
  const soldOut = event.availableSeats === 0;
  const hasStarted = new Date(event.date) <= new Date();
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.date));
  const price = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(event.ticketPrice);

  return <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-indigo-700">{event.category}</p><h2 className="mt-1 text-xl font-bold text-slate-900">{event.name}</h2><p className="mt-1 text-sm text-slate-500">{event.code}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${soldOut || hasStarted ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{soldOut ? 'Sold out' : hasStarted ? 'Event started' : `${event.availableSeats} seats available`}</span></div><dl className="mt-5 space-y-2 text-sm text-slate-600"><div className="flex justify-between gap-3"><dt>Venue</dt><dd className="text-right font-medium text-slate-900">{event.venue}</dd></div><div className="flex justify-between gap-3"><dt>Date & time</dt><dd className="text-right font-medium text-slate-900">{date}</dd></div><div className="flex justify-between gap-3"><dt>Ticket price</dt><dd className="text-right font-semibold text-slate-900">{price}</dd></div></dl><button aria-label={`Book ${event.name}`} className="mt-5 w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300" disabled={soldOut || hasStarted} onClick={() => onBook(event)} type="button">{soldOut ? 'Sold out' : hasStarted ? 'Event started' : 'Book tickets'}</button></article>;
}

export default EventCard;

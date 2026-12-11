import { useEffect, useState } from 'react';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import RequestError from './RequestError';

function BookingDialog({ event, onBooked, onClose }) {
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const price = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.date));
  const ticketCount = Number(quantity);
  const total = Number.isInteger(ticketCount) && ticketCount > 0 ? ticketCount * event.ticketPrice : 0;

  useEffect(() => {
    const closeOnEscape = (keyboardEvent) => { if (keyboardEvent.key === 'Escape' && !isSubmitting) onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isSubmitting, onClose]);

  const submit = async (formEvent) => {
    formEvent.preventDefault();
    if (!Number.isInteger(ticketCount) || ticketCount < 1) { setError('Choose a whole number of at least 1 ticket.'); return; }
    if (ticketCount > event.availableSeats) { setError(`Choose no more than ${event.availableSeats} tickets.`); return; }
    setError(null);
    setIsSubmitting(true);
    try {
      await eventApi.book(event.id, { tickets: ticketCount });
      onBooked(ticketCount);
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return <div aria-modal="true" className="fixed inset-0 z-50 flex items-end bg-slate-950/40 p-4 sm:items-center sm:justify-center" onMouseDown={(mouseEvent) => { if (mouseEvent.target === mouseEvent.currentTarget && !isSubmitting) onClose(); }} role="dialog" aria-label={`Book ${event.name}`}><form className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl" noValidate onSubmit={submit}><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Book tickets</p><h2 className="mt-1 text-2xl font-bold">{event.name}</h2><p className="mt-1 text-sm text-slate-600">{event.venue} · {date}</p></div><button aria-label="Close booking dialog" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" disabled={isSubmitting} onClick={onClose} type="button">×</button></div><dl className="mt-5 rounded-lg bg-slate-50 p-4 text-sm"><div className="flex justify-between"><dt>Ticket price</dt><dd>{price.format(event.ticketPrice)}</dd></div><div className="mt-2 flex justify-between font-semibold text-slate-900"><dt>Total</dt><dd>{price.format(total)}</dd></div></dl><label className="mt-5 block text-sm font-medium">Ticket quantity<input aria-describedby="quantity-help" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" disabled={isSubmitting} max={event.availableSeats} min="1" onChange={(inputEvent) => setQuantity(inputEvent.target.value)} step="1" type="number" value={quantity} /></label><p className="mt-1 text-xs text-slate-500" id="quantity-help">Up to {event.availableSeats} tickets are available.</p><div className="mt-4"><RequestError message={error} /></div><div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={isSubmitting} onClick={onClose} type="button">Cancel</button><button className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">{isSubmitting ? 'Booking…' : 'Confirm booking'}</button></div></form></div>;
}

export default BookingDialog;

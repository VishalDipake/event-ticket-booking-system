import { useEffect, useState } from 'react';
import { bookingApi } from '../services/bookingApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import RequestError from './RequestError';

function CancellationDialog({ booking, onCancelled, onClose }) {
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const eventName = booking.event?.name || 'this event';

  useEffect(() => {
    const closeOnEscape = (keyboardEvent) => { if (keyboardEvent.key === 'Escape' && !isSubmitting) onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isSubmitting, onClose]);

  const submit = async () => {
    setError(null);
    setIsSubmitting(true);
    try { await bookingApi.cancel(booking.id); onCancelled(); } catch (requestError) { setError(apiErrorMessage(requestError)); } finally { setIsSubmitting(false); }
  };

  return <div aria-label={`Cancel booking for ${eventName}`} aria-modal="true" className="fixed inset-0 z-50 flex items-end bg-slate-950/40 p-4 sm:items-center sm:justify-center" onMouseDown={(mouseEvent) => { if (mouseEvent.target === mouseEvent.currentTarget && !isSubmitting) onClose(); }} role="dialog"><div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"><h2 className="text-2xl font-bold">Cancel booking?</h2><p className="mt-3 text-slate-600">This will cancel your booking for <strong>{eventName}</strong>. The backend will confirm whether cancellation is still allowed.</p><div className="mt-4"><RequestError message={error} /></div><div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={isSubmitting} onClick={onClose} type="button">Keep booking</button><button className="rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} onClick={submit} type="button">{isSubmitting ? 'Cancelling…' : 'Confirm cancellation'}</button></div></div></div>;
}

export default CancellationDialog;

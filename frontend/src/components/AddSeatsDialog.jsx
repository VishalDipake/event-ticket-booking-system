import { useEffect, useRef, useState } from 'react';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import RequestError from './RequestError';

function AddSeatsDialog({ event, onAdded, onClose }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    const closeOnEscape = (keyboardEvent) => {
      if (keyboardEvent.key === 'Escape' && !submittingRef.current) onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const submit = async (formEvent) => {
    formEvent.preventDefault();
    if (submittingRef.current) return;
    const count = Number(seats);
    if (!Number.isInteger(count) || count <= 0) {
      setError('Seats must be a positive integer.');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await eventApi.addSeats(event.id, { seats: count });
      onAdded();
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      aria-label={`Add seats to ${event.name}`}
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 sm:items-center"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !submittingRef.current) onClose();
      }}
      role="dialog"
    >
      <form className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl" noValidate onSubmit={submit}>
        <h2 className="text-2xl font-bold">Add seats</h2>
        <p className="mt-2 text-sm text-slate-600">Add seats to {event.name}. Total and available seats will both increase.</p>
        <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="additional-seats">
          Seats to add
          <input
            aria-label="Seats to add"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            disabled={isSubmitting}
            id="additional-seats"
            min="1"
            onChange={(changeEvent) => { setSeats(changeEvent.target.value); setError(null); }}
            step="1"
            type="number"
            value={seats}
          />
        </label>
        <div className="mt-4"><RequestError message={error} /></div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={isSubmitting} onClick={onClose} type="button">Cancel</button>
          <button className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddSeatsDialog;

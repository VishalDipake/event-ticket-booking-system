import { useEffect, useRef, useState } from 'react';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import RequestError from './RequestError';

function DeleteEventDialog({ event, onDeleted, onClose }) {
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

  const remove = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await eventApi.remove(event.id);
      onDeleted();
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      aria-label={`Delete ${event.name}`}
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 sm:items-center"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !submittingRef.current) onClose();
      }}
      role="dialog"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-2xl font-bold">Delete event?</h2>
        <p className="mt-3 text-slate-600">This will permanently delete <strong>{event.name}</strong>.</p>
        <div className="mt-4"><RequestError message={error} /></div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={isSubmitting} onClick={onClose} type="button">Cancel</button>
          <button className="rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} onClick={remove} type="button">
            {isSubmitting ? 'Deleting…' : 'Confirm delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteEventDialog;

import { useEffect, useState } from 'react';
import AddSeatsDialog from '../components/AddSeatsDialog';
import AdminEventCard from '../components/AdminEventCard';
import DeleteEventDialog from '../components/DeleteEventDialog';
import EventFormDialog from '../components/EventFormDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import RequestError from '../components/RequestError';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';

function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    const loadEvents = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await eventApi.list();
        if (isCurrent) setEvents(response.data.events);
      } catch (requestError) {
        if (isCurrent) {
          setEvents([]);
          setError(apiErrorMessage(requestError));
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    loadEvents();
    return () => { isCurrent = false; };
  }, [retry]);

  const openDialog = (nextDialog) => {
    setSuccess(null);
    setDialog(nextDialog);
  };

  const mutationCompleted = (message) => {
    setDialog(null);
    setSuccess(message);
    setRetry((current) => current + 1);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Administration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Event management</h1>
          <p className="mt-2 text-slate-600">Create and manage upcoming events.</p>
        </div>
        <button
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          onClick={() => openDialog({ type: 'create' })}
          type="button"
        >
          Create Event
        </button>
      </section>

      {success && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">{success}</div>}

      {error && (
        <div className="space-y-3">
          <RequestError message={error} />
          <button
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            onClick={() => setRetry((current) => current + 1)}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? <LoadingSpinner label="Loading events" /> : !error && events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          <p>No upcoming events found.</p>
          <button
            className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            onClick={() => openDialog({ type: 'create' })}
            type="button"
          >
            Create your first event
          </button>
        </div>
      ) : !error && (
        <div className="grid gap-5 lg:grid-cols-2">
          {events.map((event) => (
            <AdminEventCard
              event={event}
              key={event.id}
              onAddSeats={(selectedEvent) => openDialog({ type: 'add-seats', event: selectedEvent })}
              onDelete={(selectedEvent) => openDialog({ type: 'delete', event: selectedEvent })}
              onEdit={(selectedEvent) => openDialog({ type: 'edit', event: selectedEvent })}
            />
          ))}
        </div>
      )}

      {dialog?.type === 'create' && (
        <EventFormDialog event={null} onClose={() => setDialog(null)} onSaved={mutationCompleted} />
      )}
      {dialog?.type === 'edit' && (
        <EventFormDialog event={dialog.event} onClose={() => setDialog(null)} onSaved={mutationCompleted} />
      )}
      {dialog?.type === 'add-seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onAdded={() => mutationCompleted('Seats added.')}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteEventDialog
          event={dialog.event}
          onClose={() => setDialog(null)}
          onDeleted={() => mutationCompleted('Event deleted.')}
        />
      )}
    </div>
  );
}

export default AdminDashboardPage;

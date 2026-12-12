import { useEffect, useRef, useState } from 'react';
import { eventApi } from '../services/eventApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import { changedEventFields, eventFormPayload, eventToFormValues, validateEventForm } from '../utils/eventForm';
import RequestError from './RequestError';

function EventFormDialog({ event, onSaved, onClose }) {
  const [values, setValues] = useState(() => eventToFormValues(event));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const originalValues = eventToFormValues(event);

  useEffect(() => {
    const closeOnEscape = (keyboardEvent) => {
      if (keyboardEvent.key === 'Escape' && !submittingRef.current) onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const updateField = (changeEvent) => {
    const { name, value } = changeEvent.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setError(null);
  };

  const submit = async (formEvent) => {
    formEvent.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validateEventForm(values, event);
    setFieldErrors(validationErrors);
    setError(null);
    if (Object.keys(validationErrors).length) return;

    const payload = event ? changedEventFields(values, originalValues) : eventFormPayload(values);
    if (event && !Object.keys(payload).length) {
      setError('Make at least one change before saving.');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      if (event) {
        await eventApi.update(event.id, payload);
        onSaved('Event updated.');
      } else {
        await eventApi.create(payload);
        onSaved('Event created.');
      }
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const field = (name, label, type = 'text', options = {}) => (
    <div>
      <label className="block text-sm font-medium text-slate-700" htmlFor={`event-${name}`}>
        {label}
        <input
          aria-describedby={fieldErrors[name] ? `event-${name}-error` : undefined}
          aria-invalid={Boolean(fieldErrors[name])}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
          disabled={isSubmitting}
          id={`event-${name}`}
          name={name}
          onChange={updateField}
          type={type}
          value={values[name]}
          {...options}
        />
      </label>
      {fieldErrors[name] && <span className="mt-1 block text-xs text-red-700" id={`event-${name}-error`}>{fieldErrors[name]}</span>}
    </div>
  );

  return (
    <div
      aria-label={event ? `Edit ${event.name}` : 'Create event'}
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 sm:items-center"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !submittingRef.current) onClose();
      }}
      role="dialog"
    >
      <form className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl" noValidate onSubmit={submit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{event ? 'Event management' : 'New event'}</p>
            <h2 className="mt-1 text-2xl font-bold">{event ? 'Edit event' : 'Create event'}</h2>
          </div>
          <button aria-label="Close event form" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" disabled={isSubmitting} onClick={onClose} type="button">×</button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {field('name', 'Name')}
          {field('code', 'Code')}
          {field('date', 'Date and time', 'datetime-local')}
          {field('venue', 'Venue')}
          {field('category', 'Category')}
          {field('coverImage', 'Cover image URL', 'url')}
          {field('address', 'Full address')}
          {field('city', 'City')}
          {field('mapUrl', 'Google Maps URL', 'url')}
          {field('startTime', 'Start time', 'time')}
          {field('endTime', 'End time', 'time')}
          {field('ticketPrice', 'Ticket price', 'number', { min: '0.01', step: '0.01' })}
          {field('totalSeats', 'Total seats', 'number', { min: '1', step: '1' })}
          {field('organizerName', 'Organizer')}
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2" htmlFor="event-shortDescription">
            Short description
            <textarea
              aria-describedby={fieldErrors.shortDescription ? 'event-shortDescription-error' : undefined}
              aria-invalid={Boolean(fieldErrors.shortDescription)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              disabled={isSubmitting}
              id="event-shortDescription"
              name="shortDescription"
              onChange={updateField}
              rows="2"
              value={values.shortDescription}
            />
            {fieldErrors.shortDescription && <span className="mt-1 block text-xs text-red-700" id="event-shortDescription-error">{fieldErrors.shortDescription}</span>}
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2" htmlFor="event-detailedDescription">
            Detailed description
            <textarea
              aria-describedby={fieldErrors.detailedDescription ? 'event-detailedDescription-error' : undefined}
              aria-invalid={Boolean(fieldErrors.detailedDescription)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              disabled={isSubmitting}
              id="event-detailedDescription"
              name="detailedDescription"
              onChange={updateField}
              rows="4"
              value={values.detailedDescription}
            />
            {fieldErrors.detailedDescription && <span className="mt-1 block text-xs text-red-700" id="event-detailedDescription-error">{fieldErrors.detailedDescription}</span>}
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2" htmlFor="event-description">
            Description
            <textarea
              aria-invalid={Boolean(fieldErrors.description)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              disabled={isSubmitting}
              id="event-description"
              name="description"
              onChange={updateField}
              rows="3"
              value={values.description}
            />
          </label>
        </div>
        <div className="mt-4"><RequestError message={error} /></div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={isSubmitting} onClick={onClose} type="button">Cancel</button>
          <button className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EventFormDialog;

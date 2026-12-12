function AdminEventCard({ event, onEdit, onAddSeats, onDelete, onPublish, onCancel, onUnpublish }) {
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.date));
  const price = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(event.ticketPrice);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-indigo-700">{event.category}</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">{event.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{event.code}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{event.availableSeats} / {event.totalSeats} seats available</span>
      </div>
      <dl className="mt-5 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
        <div><dt className="inline">Venue: </dt><dd className="inline font-medium text-slate-900">{event.venue}</dd></div>
        <div><dt className="inline">Date: </dt><dd className="inline font-medium text-slate-900">{date}</dd></div>
        <div><dt className="inline">Ticket price: </dt><dd className="inline font-semibold text-slate-900">{price}</dd></div>
        {event.description && <div className="sm:col-span-2"><dt className="inline">Description: </dt><dd className="inline text-slate-700">{event.description}</dd></div>}
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <button aria-label={`Edit ${event.name}`} className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-500" onClick={() => onEdit(event)} type="button">Edit</button>
        <button aria-label={`Add seats to ${event.name}`} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => onAddSeats(event)} type="button">Add seats</button>
        {event.status === 'DRAFT' && onPublish && <button className="rounded-md border border-emerald-300 px-3 py-2 text-sm font-semibold text-emerald-700" onClick={() => onPublish(event)} type="button">Publish</button>}
        {event.status === 'PUBLISHED' && onCancel && <button className="rounded-md border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-700" onClick={() => onCancel(event)} type="button">Cancel event</button>}
        {event.status === 'PUBLISHED' && onUnpublish && <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700" onClick={() => onUnpublish(event)} type="button">Unpublish</button>}
        <button aria-label={`Delete ${event.name}`} className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => onDelete(event)} type="button">Delete</button>
      </div>
    </article>
  );
}

export default AdminEventCard;

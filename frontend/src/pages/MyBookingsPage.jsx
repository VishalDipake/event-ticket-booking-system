import { useEffect, useState } from 'react';
import BookingCard from '../components/BookingCard';
import CancellationDialog from '../components/CancellationDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import RequestError from '../components/RequestError';
import { bookingApi } from '../services/bookingApi';
import { apiErrorMessage } from '../utils/apiErrorMessage';

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [cancellingBooking, setCancellingBooking] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    const loadBookings = async () => {
      setIsLoading(true);
      setError(null);
      try { const response = await bookingApi.mine(); if (isCurrent) setBookings(response.data.bookings); } catch (requestError) { if (isCurrent) { setBookings([]); setError(apiErrorMessage(requestError)); } } finally { if (isCurrent) setIsLoading(false); }
    };
    loadBookings();
    return () => { isCurrent = false; };
  }, [retry]);

  const cancelled = () => { setCancellingBooking(null); setSuccess('Booking cancelled.'); setRetry((value) => value + 1); };

  return <div className="space-y-6"><section><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Account</p><h1 className="mt-1 text-3xl font-bold tracking-tight">My bookings</h1><p className="mt-2 text-slate-600">Review your ticket history and manage eligible upcoming bookings.</p></section>{success && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">{success}</div>}{error && <div className="space-y-3"><RequestError message={error} /><button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" onClick={() => setRetry((value) => value + 1)} type="button">Retry</button></div>}{isLoading ? <LoadingSpinner label="Loading bookings" /> : !error && bookings.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">You do not have any bookings yet.</div> : !error && <div className="grid gap-5 lg:grid-cols-2">{bookings.map((booking) => <BookingCard booking={booking} key={booking.id} onCancel={setCancellingBooking} />)}</div>}{cancellingBooking && <CancellationDialog booking={cancellingBooking} onCancelled={cancelled} onClose={() => setCancellingBooking(null)} />}</div>;
}
export default MyBookingsPage;

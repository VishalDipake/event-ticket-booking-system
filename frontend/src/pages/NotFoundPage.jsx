import { Link } from 'react-router-dom';
function NotFoundPage() { return <section className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10"><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">404</p><h1 className="mt-2 text-3xl font-bold">Page not found</h1><Link className="mt-5 inline-flex rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" to="/events">Browse events</Link></section>; }
export default NotFoundPage;

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import RequestError from '../components/RequestError';
import useAuth from '../hooks/useAuth';

function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '' });
  const [validationErrors, setValidationErrors] = useState({});
  const { login, error, clearError, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from?.pathname || '/events';

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) nextErrors.email = 'Enter a valid email address.';
    if (!values.password) nextErrors.password = 'Password is required.';
    setValidationErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try { await login(values); navigate(destination, { replace: true }); } catch { /* Context exposes the server message. */ }
  };

  return <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h1 className="text-3xl font-bold">Welcome back</h1><p className="mt-2 text-slate-600">Sign in to manage your bookings.</p><form className="mt-6 space-y-4" onSubmit={submit}><label className="block text-sm font-medium">Email<input autoComplete="email" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="email" onChange={(event) => { clearError(); setValues({ ...values, email: event.target.value }); }} type="email" value={values.email} /></label>{validationErrors.email && <p className="text-sm text-red-700">{validationErrors.email}</p>}<label className="block text-sm font-medium">Password<input autoComplete="current-password" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="password" onChange={(event) => { clearError(); setValues({ ...values, password: event.target.value }); }} type="password" value={values.password} /></label>{validationErrors.password && <p className="text-sm text-red-700">{validationErrors.password}</p>}<RequestError message={error} /><button className="w-full rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60" disabled={isLoading} type="submit">{isLoading ? 'Signing in…' : 'Sign in'}</button></form><p className="mt-5 text-sm text-slate-600">Need an account? <Link className="font-semibold text-indigo-700" to="/register">Register</Link></p></section>;
}
export default LoginPage;

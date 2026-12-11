import { Link, NavLink, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const navigation = [{ label: 'Events', to: '/events' }, { label: 'My Bookings', to: '/bookings' }];

function AppLayout() {
  const { user, logout } = useAuth();
  return <div className="min-h-screen"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6"><Link className="text-lg font-bold tracking-tight text-indigo-700" to="/events">EventHub</Link><nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 text-sm font-medium">{navigation.map((item) => <NavLink className={({ isActive }) => `rounded-md px-3 py-2 transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`} key={item.to} to={item.to}>{item.label}</NavLink>)}{user?.role === 'admin' && <NavLink className={({ isActive }) => `rounded-md px-3 py-2 transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`} to="/admin">Admin</NavLink>}{user ? <button className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100" onClick={logout} type="button">Log out</button> : <NavLink className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100" to="/login">Sign in</NavLink>}</nav></div></header><main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6"><Outlet /></main></div>;
}

export default AppLayout;

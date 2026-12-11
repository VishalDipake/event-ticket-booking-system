import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthContext } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';

function renderRoutes(contextValue, initialEntry) {
  render(
    <AuthContext.Provider value={contextValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/events" element={<p>Events page</p>} />
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated visitors to login', () => {
    renderRoutes({ user: null, isLoading: false }, '/admin');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('redirects a non-admin user away from the admin page', () => {
    renderRoutes({ user: { role: 'user' }, isLoading: false }, '/admin');
    expect(screen.getByText('Events page')).toBeInTheDocument();
  });

  it('allows an admin user to access the admin page', () => {
    renderRoutes({ user: { role: 'admin' }, isLoading: false }, '/admin');
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });

  it('allows an authenticated user to access a general protected page', () => {
    render(
      <AuthContext.Provider value={{ user: { role: 'user' }, isLoading: false }}>
        <MemoryRouter initialEntries={['/bookings']}>
          <Routes>
            <Route path="/login" element={<p>Login page</p>} />
            <Route element={<ProtectedRoute />}><Route path="/bookings" element={<p>Bookings page</p>} /></Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Bookings page')).toBeInTheDocument();
  });
});

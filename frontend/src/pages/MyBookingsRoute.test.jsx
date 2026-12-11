import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';

import ProtectedRoute from '../components/ProtectedRoute';
import { AuthContext } from '../context/AuthContext';
import MyBookingsPage from './MyBookingsPage';

vi.mock('../services/bookingApi', () => ({ bookingApi: { mine: vi.fn() } }));

it('redirects unauthenticated visitors away from My Bookings', () => {
  render(<AuthContext.Provider value={{ user: null, isLoading: false }}><MemoryRouter initialEntries={['/bookings']}><Routes><Route path="/login" element={<p>Login page</p>} /><Route element={<ProtectedRoute />}><Route path="/bookings" element={<MyBookingsPage />} /></Route></Routes></MemoryRouter></AuthContext.Provider>);
  expect(screen.getByText('Login page')).toBeInTheDocument();
});

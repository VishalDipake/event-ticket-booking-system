import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import AppLayout from './AppLayout';
import { AuthContext } from '../context/AuthContext';

function renderLayout(user) {
  return render(
    <AuthContext.Provider value={{ user, logout: () => {} }}>
      <MemoryRouter><AppLayout /></MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('AppLayout admin navigation', () => {
  it('shows the Admin link only to authenticated admin users', () => {
    const { rerender } = renderLayout(null);
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    rerender(
      <AuthContext.Provider value={{ user: { role: 'user' }, logout: () => {} }}>
        <MemoryRouter><AppLayout /></MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    rerender(
      <AuthContext.Provider value={{ user: { role: 'admin' }, logout: () => {} }}>
        <MemoryRouter><AppLayout /></MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });
});

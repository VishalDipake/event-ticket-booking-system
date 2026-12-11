import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthContext } from '../context/AuthContext';
import RegisterPage from './RegisterPage';

const unauthenticatedContext = {
  user: null,
  isLoading: false,
  error: null,
  register: async () => undefined,
  clearError: () => undefined,
};

describe('RegisterPage', () => {
  it('shows client-side validation errors before submitting an incomplete registration', async () => {
    const user = userEvent.setup();

    render(
      <AuthContext.Provider value={unauthenticatedContext}>
        <MemoryRouter><RegisterPage /></MemoryRouter>
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();
  });
});

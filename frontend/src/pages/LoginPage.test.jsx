import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthContext } from '../context/AuthContext';
import LoginPage from './LoginPage';

const unauthenticatedContext = {
  user: null,
  isLoading: false,
  error: null,
  login: async () => undefined,
  clearError: () => undefined,
};

describe('LoginPage', () => {
  it('shows client-side validation errors before submitting invalid credentials', async () => {
    const user = userEvent.setup();

    render(
      <AuthContext.Provider value={unauthenticatedContext}>
        <MemoryRouter><LoginPage /></MemoryRouter>
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
  });
});

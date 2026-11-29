import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import ResetPasswordPage from './ResetPasswordPage.jsx';

test('password reset validation blocks weak password', async () => {
  render(
    <MemoryRouter>
      <AppProviders>
        <ResetPasswordPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.type(screen.getByLabelText(/new password/i), 'short');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'short');
  await userEvent.click(screen.getByRole('button', { name: /save new password/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/at least 12 characters/i);
});

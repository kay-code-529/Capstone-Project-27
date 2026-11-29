import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import LoginPage from './LoginPage.jsx';

test('login pre-fills demo credentials for selected role', async () => {
  render(
    <MemoryRouter>
      <AppProviders>
        <LoginPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: /inspector/i }));
  expect(screen.getByLabelText(/email address/i)).toHaveValue('inspector@demo.rensafe.gh');
});

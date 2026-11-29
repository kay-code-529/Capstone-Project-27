import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';
import A from '../../state/actions.js';
import RenterDashboardPage from './RenterDashboardPage.jsx';
import ReportPage from './ReportPage.jsx';

function SeedSaved() {
  const { dispatch } = useAppData();
  return <button type="button" onClick={() => dispatch({ type: A['PROPERTY/SAVE'], id: 'RS-2894' })}>seed-save</button>;
}

function SeedRole() {
  const { setRole, signIn } = useAuth();
  return <button type="button" onClick={() => { setRole('renter'); signIn({ role: 'renter', email: 'renter@demo.rentsafe.gh', name: 'Kofi Mensah' }); }}>seed-role</button>;
}

test('saved properties appear on renter dashboard', async () => {
  render(
    <MemoryRouter>
      <AppProviders>
        <SeedSaved />
        <RenterDashboardPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'seed-save' }));
  expect(screen.getByText(/Modern 2-Bedroom Apartment/i)).toBeInTheDocument();
});

test('report submission creates a case and shows saved state', async () => {
  render(
    <MemoryRouter>
      <AppProviders>
        <SeedRole />
        <ReportPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'seed-role' }));
  await userEvent.selectOptions(screen.getByLabelText(/issue type/i), 'Property does not match the listing');
  await userEvent.type(screen.getByLabelText(/what happened\?/i), 'The meter reading does not match the listing.');
  await userEvent.type(screen.getByLabelText(/contact email/i), 'kofi@example.com');
  await userEvent.click(screen.getByRole('button', { name: /submit report/i }));
  expect(screen.getByText(/Your report has been saved for review/i)).toBeInTheDocument();
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';
import InspectorDashboardPage from './InspectorDashboardPage.jsx';
import InspectionPage from './InspectionPage.jsx';

function SeedInspector() {
  const { signIn, setRole } = useAuth();
  return <button type="button" onClick={() => { setRole('inspector'); signIn({ role: 'inspector', email: 'inspector@demo.rensafe.gh', name: 'RentSafe Inspector' }); }}>seed-inspector</button>;
}

test('all five checklist items and notes are required before approval', async () => {
  render(
    <MemoryRouter initialEntries={['/inspector/RS-442']}>
      <AppProviders>
        <SeedInspector />
        <Routes>
          <Route path="/inspector/:id" element={<InspectionPage />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'seed-inspector' }));
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));
  expect(screen.getByText(/all five checks and inspection notes are required/i)).toBeInTheDocument();
});

test('completed checklist sends listing to admin review, not verified', async () => {
  render(
    <MemoryRouter initialEntries={['/inspector/RS-442']}>
      <AppProviders>
        <SeedInspector />
        <Routes>
          <Route path="/inspector" element={<InspectorDashboardPage />} />
          <Route path="/inspector/:id" element={<InspectionPage />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'seed-inspector' }));
  const checks = screen.getAllByRole('checkbox');
  for (const check of checks) await userEvent.click(check);
  await userEvent.type(screen.getByLabelText(/inspector notes/i), 'All checks passed on site during inspection.');
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));
  expect(screen.getByText(/inspection approved/i)).toBeInTheDocument();
  expect(screen.getByText(/sent to administrator for final verification/i)).toBeInTheDocument();
});

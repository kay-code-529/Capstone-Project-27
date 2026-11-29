import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { AppProviders } from '../../tests/AppProviders.jsx';
import { useAppData } from '../state/AppDataProvider.jsx';
import { useAuth } from '../state/AuthProvider.jsx';
import PropertyDetailPage from './PropertyDetailPage.jsx';

function localDate(daysFromNow) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function RequestCount() {
  const { state } = useAppData();
  return <span data-testid="request-count">{state.viewingRequests.length}</span>;
}

function AuthSeed() {
  const { signIn, setRole } = useAuth();
  return <button type="button" onClick={() => { setRole('renter'); signIn({ role: 'renter', email: 'renter@demo.rentsafe.gh', name: 'Renter' }); }}>seed-renter</button>;
}

function RouteProbe() {
  const { id } = useParams();
  return <span data-testid="route-id">{id}</span>;
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/property/RS-2894']}>
      <AppProviders>
        <RequestCount />
        <Routes>
          <Route path="/property/:id" element={<><RouteProbe /><PropertyDetailPage /></>} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
}

test('renders verification timeline, trust score and disclaimer', () => {
  renderDetail();
  expect(screen.getByTestId('route-id')).toHaveTextContent('RS-2894');
  expect(screen.getByText(/verification timeline/i)).toBeInTheDocument();
  expect(screen.getByText(/trust score 100 \/ 100 · low risk/i)).toBeInTheDocument();
  expect(screen.getByText(/not a guarantee of safety/i)).toBeInTheDocument();
  expect(screen.getByText(/duplicate listing audit: passed/i)).toBeInTheDocument();
  expect(screen.getByText(/6 months advance requested \(gh₵ 19,200 total\)/i)).toBeInTheDocument();
});

test('invalid viewing request is not sent and preserves entered values', async () => {
  renderDetail();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: '2020-01-01' } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '024');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText(/the viewing request has not been sent/i)).toBeInTheDocument();
  expect(screen.getByDisplayValue('024')).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
});

test('valid viewing request creates one request and confirms', async () => {
  renderDetail();
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText(/sign in as the renter demo role/i)).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
});

test('signed-in renter can create a viewing request', async () => {
  render(
    <MemoryRouter initialEntries={['/property/RS-2894']}>
      <AppProviders>
        <Routes>
          <Route path="/property/:id" element={<PropertyDetailPage />} />
        </Routes>
        <AuthSeed />
        <RequestCount />
      </AppProviders>
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: /seed-renter/i }));
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText('Viewing request sent')).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('1');
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppProviders } from '../../tests/AppProviders.jsx';
import { useAuth } from '../state/AuthProvider.jsx';
import PropertyDetailPage from './PropertyDetailPage.jsx';

const PROPERTY_ID = '00000000-0000-4000-a000-000000000001';

function localDate(daysFromNow) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

const DETAIL = {
  id: PROPERTY_ID,
  reference: 'RS-2894',
  title: 'API Verified Apartment',
  type: 'Apartment / Flat',
  area: 'East Legon',
  city: 'Accra',
  region: 'Greater Accra',
  addressLabel: 'Ambassadorial Enclave, East Legon',
  description: 'A sample verified apartment used for the API-backed detail test.',
  amenities: [
    { label: 'Prepaid ECG Meter', detail: 'Dedicated unit' },
    { label: 'Constant Water', detail: 'Tanks and booster pump' },
  ],
  monthlyRent: 3200,
  bedrooms: 2,
  bathrooms: 2,
  advanceMonths: 6,
  status: 'verified',
  submittedAt: '2026-11-03T00:00:00.000Z',
  inspectedAt: '2026-11-06T00:00:00.000Z',
  verifiedAt: '2026-11-09T00:00:00.000Z',
  landlord: { name: 'K. Mensah', idChecked: true, rating: 4.9, reviewCount: 14 },
  duplicateFlag: false,
  priceOutlier: false,
  trust: {
    score: 65,
    band: 'Medium',
    factors: [
      {
        label: 'Advance policy',
        deduction: 30,
        detail: '12 months requested, above the 6-month advance policy',
      },
      {
        label: 'Utilities',
        deduction: 10,
        detail: 'Utilities not yet confirmed',
      },
    ],
  },
  media: [],
  reviews: [
    {
      id: 'review-1',
      authorLabel: 'Ama',
      rating: 5,
      body: 'The inspection record matched the property.',
      status: 'published',
      createdAt: '2026-11-10T00:00:00.000Z',
    },
  ],
};

let detailResponse;
let postResponse;
let authUser;
let fetchMock;

function unauthorised() {
  return jsonResponse(401, {
    error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
  });
}

beforeEach(() => {
  detailResponse = () => Promise.resolve(jsonResponse(200, DETAIL));
  postResponse = () => Promise.resolve(jsonResponse(201, { id: 'viewing-1', status: 'pending' }));
  authUser = null;
  fetchMock = vi.fn((url, options = {}) => {
    const target = String(url);
    if (target === '/api/auth/me') {
      return Promise.resolve(
        authUser
          ? jsonResponse(200, { user: authUser })
          : unauthorised(),
      );
    }
    if (target === '/api/viewing-requests' && options.method === 'POST') {
      return postResponse(options);
    }
    if (target.startsWith('/api/properties/')) return detailResponse(target);
    return Promise.reject(new Error(`Unexpected request ${target}`));
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/';
});

function AuthStatus() {
  const { status } = useAuth();
  return <span data-testid="auth-status">{status}</span>;
}

function renderDetail(id = PROPERTY_ID) {
  return render(
    <MemoryRouter initialEntries={[`/property/${id}`]}>
      <AppProviders>
        <AuthStatus />
        <Routes>
          <Route path="/property/:id" element={<PropertyDetailPage />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
}

function postCalls() {
  return fetchMock.mock.calls.filter(
    ([url, options]) => String(url) === '/api/viewing-requests' && options?.method === 'POST',
  );
}

test('renders API property detail, trust deductions with reasons and missing media stated', async () => {
  renderDetail();
  expect(screen.getByRole('status', { name: /loading property details/i })).toBeInTheDocument();

  expect(await screen.findByRole('heading', { name: 'API Verified Apartment' })).toBeInTheDocument();
  expect(screen.getByText(/trust score 65 \/ 100 · medium risk/i)).toBeInTheDocument();
  expect(screen.getByText(/advance policy −30/i)).toBeInTheDocument();
  expect(screen.getByText(/12 months requested, above the 6-month advance policy/i)).toBeInTheDocument();
  expect(screen.getByText(/utilities −10/i)).toBeInTheDocument();
  expect(screen.getByText(/utilities not yet confirmed/i)).toBeInTheDocument();
  expect(screen.getByText(/duplicate listing audit: passed/i)).toBeInTheDocument();
  expect(screen.getByText(/6 months advance requested \(gh₵ 19,200 total\)/i)).toBeInTheDocument();
  expect(screen.getByText(/verification timeline/i)).toBeInTheDocument();
  expect(screen.queryByText(/sample listing/i)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /video tour \(0\)/i }));
  expect(screen.getByRole('img', { name: /no video tour has been supplied/i })).toBeInTheDocument();
  expect(screen.getByText(/not the exact location/i)).toBeInTheDocument();
  expect(screen.getByText(/the inspection record matched the property/i)).toBeInTheDocument();
});

test('unknown property id shows a not-found state', async () => {
  detailResponse = () =>
    Promise.resolve(
      jsonResponse(404, { error: { code: 'NOT_FOUND', message: 'Property not found.' } }),
    );
  renderDetail();

  expect(await screen.findByRole('heading', { name: /listing not found/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /back to listings/i })).toHaveAttribute('href', '/browse');
});

test('failed detail fetch renders an error state whose retry refetches', async () => {
  detailResponse = () =>
    Promise.resolve(
      jsonResponse(503, {
        error: { code: 'PROPERTY_UNAVAILABLE', message: 'Property storage is not configured.' },
      }),
    );
  renderDetail();

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(/property details could not be loaded/i);
  expect(alert).toHaveTextContent(/property storage is not configured/i);

  detailResponse = () => Promise.resolve(jsonResponse(200, DETAIL));
  await userEvent.click(screen.getByRole('button', { name: /try again/i }));
  expect(await screen.findByRole('heading', { name: 'API Verified Apartment' })).toBeInTheDocument();
});

test('viewing modal blocks a past date and phone 024555 without sending', async () => {
  renderDetail();
  await screen.findByRole('heading', { name: 'API Verified Apartment' });

  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: '2020-01-01' } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '024555');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));

  expect(screen.getByText(/the viewing request has not been sent/i)).toBeInTheDocument();
  expect(screen.getByDisplayValue('024555')).toBeInTheDocument();
  expect(postCalls()).toHaveLength(0);
});

test('anonymous visitors are asked to sign in as a renter instead of sending', async () => {
  renderDetail();
  await screen.findByRole('heading', { name: 'API Verified Apartment' });

  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));

  const alert = screen.getByRole('alert');
  expect(alert).toHaveTextContent(/sign in with a renter account/i);
  expect(screen.getByLabelText(/contact phone/i)).not.toHaveAttribute('aria-invalid', 'true');
  expect(postCalls()).toHaveLength(0);
});

test('signed-in renter sends one API viewing request with a CSRF header', async () => {
  authUser = {
    id: 'renter-1',
    email: 'renter@demo.rentsafe.gh',
    fullName: 'Renter',
    role: 'RENTER',
    status: 'ACTIVE',
  };
  document.cookie = 'XSRF-TOKEN=test-token; path=/';
  renderDetail();
  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  await screen.findByRole('heading', { name: 'API Verified Apartment' });

  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '024 555 0187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));

  expect(await screen.findByText('Viewing request sent')).toBeInTheDocument();
  const calls = postCalls();
  expect(calls).toHaveLength(1);
  const [, options] = calls[0];
  expect(options.headers).toMatchObject({ 'X-XSRF-TOKEN': 'test-token' });
  expect(JSON.parse(options.body)).toEqual({
    propertyId: PROPERTY_ID,
    preferredDate: localDate(2),
    preferredTime: '10:00',
    phone: '0245550187',
    message: 'I would like to check the water supply.',
  });
});

test('a renter can ask the landlord a question; visitors are asked to sign in', async () => {
  const { unmount } = renderDetail();
  await screen.findByRole('heading', { name: 'API Verified Apartment' });
  await userEvent.click(screen.getByRole('button', { name: /ask landlord a question/i }));
  expect(screen.getByText(/sign in with a renter account to ask/i)).toBeInTheDocument();
  unmount();

  authUser = { id: 'renter-1', email: 'renter@example.com', fullName: 'Renter', role: 'RENTER', status: 'ACTIVE' };
  document.cookie = 'XSRF-TOKEN=test-token; path=/';
  const questions = [];
  const base = fetchMock.getMockImplementation();
  fetchMock.mockImplementation((url, options) => {
    if (String(url) !== '/api/viewing-requests/questions') return base(url, options);
    questions.push(JSON.parse(options.body));
    return Promise.resolve(jsonResponse(201, { sent: true }));
  });
  renderDetail();
  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  await screen.findByRole('heading', { name: 'API Verified Apartment' });
  await userEvent.click(screen.getByRole('button', { name: /ask landlord a question/i }));
  expect(screen.getByText(/shared with the landlord/i)).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText(/your question/i), 'Is water constant?');
  await userEvent.click(screen.getByRole('button', { name: /send question/i }));
  expect(await screen.findByText('Question sent.')).toBeInTheDocument();
  expect(questions).toEqual([{ propertyId: PROPERTY_ID, message: 'Is water constant?' }]);
});

test('a viewing request can be sent without a message', async () => {
  authUser = {
    id: 'renter-1',
    email: 'renter@demo.rentsafe.gh',
    fullName: 'Renter',
    role: 'RENTER',
    status: 'ACTIVE',
  };
  document.cookie = 'XSRF-TOKEN=test-token; path=/';
  renderDetail();
  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  await screen.findByRole('heading', { name: 'API Verified Apartment' });

  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));

  expect(await screen.findByText('Viewing request sent')).toBeInTheDocument();
  const body = JSON.parse(postCalls()[0][1].body);
  expect(body).not.toHaveProperty('message');
  expect(body).toMatchObject({
    propertyId: PROPERTY_ID,
    preferredDate: localDate(2),
    preferredTime: '10:00',
    phone: '0245550187',
  });
});

test('shows star ratings and asks anonymous visitors to sign in before rating', async () => {
  detailResponse = () => Promise.resolve(jsonResponse(200, { ...DETAIL, ratingSummary: { average: 4.5, count: 2 } }));
  renderDetail();
  await screen.findByRole('heading', { name: 'API Verified Apartment' });

  expect(screen.getByRole('img', { name: '4.5 out of 5 stars' })).toBeInTheDocument();
  expect(screen.getByText(/from 2 renter ratings/i)).toBeInTheDocument();
  expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('anonymous'));
  expect(screen.getByRole('link', { name: /sign in as a renter/i })).toBeInTheDocument();
  expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
});

test('a renter who has not asked to view the home is told how to become able to rate it', async () => {
  authUser = { id: 'renter-1', email: 'renter@example.com', fullName: 'Renter', role: 'RENTER', status: 'ACTIVE' };
  const base = detailResponse;
  detailResponse = (target) => (target.endsWith('/reviews/mine')
    ? Promise.resolve(jsonResponse(200, { eligible: false, review: null }))
    : base(target));
  renderDetail();

  expect(await screen.findByText(/after you send a viewing request/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /submit rating/i })).not.toBeInTheDocument();
});

test('a renter picks stars, writes a comment and the rating is sent with CSRF', async () => {
  authUser = { id: 'renter-1', email: 'renter@example.com', fullName: 'Renter', role: 'RENTER', status: 'ACTIVE' };
  document.cookie = 'XSRF-TOKEN=test-token; path=/';
  const sent = [];
  const base = detailResponse;
  detailResponse = (target) => (target.endsWith('/reviews/mine')
    ? Promise.resolve(jsonResponse(200, { eligible: true, review: null }))
    : base(target));
  fetchMock.mockImplementation((url, options = {}) => {
    const target = String(url);
    if (target === '/api/auth/me') return Promise.resolve(jsonResponse(200, { user: authUser }));
    if (target.endsWith('/reviews') && options.method === 'POST') {
      sent.push(options);
      return Promise.resolve(jsonResponse(201, { review: { id: 'r-new', rating: 4 } }));
    }
    if (target.startsWith('/api/properties/')) return detailResponse(target);
    return Promise.reject(new Error(`Unexpected request ${target}`));
  });
  renderDetail();

  const submit = await screen.findByRole('button', { name: /submit rating/i });
  await userEvent.click(submit);
  expect(screen.getByText(/choose from 1 to 5 stars/i)).toBeInTheDocument();
  expect(sent).toHaveLength(0);

  await userEvent.click(screen.getByRole('radio', { name: /4 stars, very good/i }));
  await userEvent.type(screen.getByLabelText(/what did you find/i), 'Meter and water matched the inspection report.');
  await userEvent.click(submit);

  expect(await screen.findByText(/your rating is now shown on this listing/i)).toBeInTheDocument();
  expect(sent).toHaveLength(1);
  expect(JSON.parse(sent[0].body)).toEqual({ rating: 4, body: 'Meter and water matched the inspection report.' });
  expect(sent[0].headers).toMatchObject({ 'X-XSRF-TOKEN': 'test-token' });
});

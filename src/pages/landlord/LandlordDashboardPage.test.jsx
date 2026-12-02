import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { apiUser, failure, listOf, renderAt, stubApi } from '../../../tests/stubApi.jsx';
import LandlordDashboardPage from './LandlordDashboardPage.jsx';
import ListingFormPage from './ListingFormPage.jsx';
import ListingStatusPage from './ListingStatusPage.jsx';

const LISTING = {
  id: 'p-1',
  reference: 'RS-1',
  title: 'My API Listing',
  type: 'Apartment / Flat',
  area: 'East Legon',
  addressLabel: 'Ambassadorial Enclave',
  monthlyRent: 3200,
  bedrooms: 2,
  bathrooms: 1,
  advanceMonths: 24,
  status: 'changes_requested',
  media: [],
  inspectionNotes: 'Reduce the advance.',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function photos(count = 4) {
  return Array.from({ length: count }, (_, i) => new File(['x'], `photo-${i}.jpg`, { type: 'image/jpeg' }));
}

async function fillForm({ advance = '6', files = photos() } = {}) {
  await userEvent.type(await screen.findByLabelText(/listing title/i), 'New Home');
  await userEvent.type(screen.getByLabelText(/area \/ locality/i), 'East Legon');
  await userEvent.type(screen.getByLabelText(/monthly rent/i), '3200');
  await userEvent.clear(screen.getByLabelText(/advance months requested/i));
  await userEvent.type(screen.getByLabelText(/advance months requested/i), advance);
  await userEvent.upload(screen.getByLabelText(/property photos/i), files);
  await userEvent.type(screen.getByLabelText(/id number/i), 'GHA-000000000-0');
  await userEvent.click(screen.getByRole('checkbox'));
}

test('lists only what the owned-listings endpoint returns and answers viewing requests', async () => {
  let status = 'pending';
  const calls = stubApi(apiUser('landlord'), {
    'GET /api/properties/mine': listOf([LISTING]),
    'GET /api/viewing-requests': () =>
      listOf([
        {
          id: 'v-1',
          preferredDate: '2030-01-05',
          preferredTime: '10:00',
          phone: '0245550187',
          status,
          property: { id: 'p-1', title: 'My API Listing' },
        },
      ]),
    'PATCH /api/viewing-requests/v-1/respond': (body) => {
      status = 'confirmed';
      return { request: { id: 'v-1', status, ...body } };
    },
  });
  renderAt('/landlord', '/landlord', <LandlordDashboardPage />);

  expect((await screen.findAllByText('My API Listing')).length).toBeGreaterThan(0);
  expect(calls.some((call) => call.path === '/api/properties')).toBe(false);
  await userEvent.click(await screen.findByRole('button', { name: /confirm viewing/i }));
  await waitFor(() => expect(screen.queryByRole('button', { name: /confirm viewing/i })).not.toBeInTheDocument());
  expect(calls.find((call) => call.method === 'PATCH').body).toEqual({ action: 'CONFIRM' });
  expect(screen.queryByRole('button', { name: /verify|approve/i })).not.toBeInTheDocument();
});

test('an owner with no listings sees an empty state', async () => {
  stubApi(apiUser('landlord'), {
    'GET /api/properties/mine': listOf([]),
    'GET /api/viewing-requests': listOf([]),
  });
  renderAt('/landlord', '/landlord', <LandlordDashboardPage />);
  expect(await screen.findByText(/you have not listed a property yet/i)).toBeInTheDocument();
});

test('submission requires four photos and the declaration before any API call', async () => {
  const calls = stubApi(apiUser('landlord'));
  renderAt('/landlord/submit', '/landlord/submit', <ListingFormPage />);

  await userEvent.click(await screen.findByRole('button', { name: /submit for inspection/i }));
  expect(screen.getAllByText(/at least 4 photos required/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/confirm the ownership declaration/i)).toBeInTheDocument();
  expect(calls.some((call) => call.method !== 'GET')).toBe(false);
});

test('a 24-month advance is flagged before submission', async () => {
  stubApi(apiUser('landlord'));
  renderAt('/landlord/submit', '/landlord/submit', <ListingFormPage />);
  await fillForm({ advance: '24' });
  expect(screen.getByText(/advance policy flag/i)).toBeInTheDocument();
});

test('a failed photo is retried without creating a second listing', async () => {
  let uploads = 0;
  const calls = stubApi(apiUser('landlord'), {
    'POST /api/properties': { status: 201, payload: { id: 'p-9', status: 'draft' } },
    'PATCH /api/properties/p-9': (body) => ({ id: 'p-9', ...body }),
    'POST /api/uploads': () => {
      uploads += 1;
      return uploads === 3
        ? failure(503, 'UPLOADS_UNAVAILABLE', 'Connection interrupted.')
        : { status: 201, payload: { media: { id: `m-${uploads}` } } };
    },
  });
  renderAt('/landlord/submit', '/landlord/submit', <ListingFormPage />,
    <Route path="/landlord/listings/:id" element={<p>status page</p>} />);
  await fillForm();

  await userEvent.click(screen.getByRole('button', { name: /submit for inspection/i }));
  expect(await screen.findByText(/UPLOADS_UNAVAILABLE/)).toBeInTheDocument();
  expect(screen.getByText(/your listing draft is safe/i)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /submit for inspection/i }));
  expect(await screen.findByText('status page')).toBeInTheDocument();

  expect(calls.filter((call) => call.method === 'POST' && call.path === '/api/properties')).toHaveLength(1);
  // Two succeed, one fails, then the two that are missing are sent.
  const sent = calls.filter((call) => call.path === '/api/uploads');
  expect(sent).toHaveLength(5);
  expect(sent[0].body.get('propertyId')).toBe('p-9');
  const patches = calls.filter((call) => call.method === 'PATCH');
  expect(patches.at(-1).body).toEqual({ status: 'submitted' });
  // The ID number is checked in person and never leaves the browser.
  expect(JSON.stringify(calls.map((call) => call.body))).not.toContain('GHA-000000000-0');
});

test('the status page shows the inspector notes and an edit link', async () => {
  stubApi(apiUser('landlord'), { 'GET /api/properties/mine/p-1': LISTING });
  renderAt('/landlord/listings/p-1', '/landlord/listings/:id', <ListingStatusPage />);
  expect(await screen.findByText(/reduce the advance/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /edit and resubmit/i })).toHaveAttribute('href', '/landlord/submit?edit=p-1');
});

test('corrections are resubmitted, never verified, and a listing in review cannot be edited', async () => {
  const media = Array.from({ length: 4 }, (_, i) => ({ id: `m-${i}`, kind: 'photo' }));
  const calls = stubApi(apiUser('landlord'), {
    'GET /api/properties/mine/p-1': { ...LISTING, media },
    'PATCH /api/properties/p-1': (body) => ({ id: 'p-1', ...body }),
    'GET /api/properties/mine/p-2': { ...LISTING, id: 'p-2', status: 'verified', media },
  });
  const view = renderAt('/landlord/submit?edit=p-1', '/landlord/submit', <ListingFormPage />,
    <Route path="/landlord/listings/:id" element={<p>status page</p>} />);
  const advance = await screen.findByLabelText(/advance months requested/i);
  await userEvent.clear(advance);
  await userEvent.type(advance, '6');
  await userEvent.type(screen.getByLabelText(/id number/i), 'GHA-000000000-0');
  await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(screen.getByRole('button', { name: /save corrections and send/i }));
  expect(await screen.findByText('status page')).toBeInTheDocument();
  expect(calls.filter((call) => call.method === 'PATCH').at(-1).body).toEqual({ status: 'resubmitted' });
  view.unmount();

  renderAt('/landlord/submit?edit=p-2', '/landlord/submit', <ListingFormPage />);
  expect(await screen.findByText(/cannot be edited while it is in this state/i)).toBeInTheDocument();
});

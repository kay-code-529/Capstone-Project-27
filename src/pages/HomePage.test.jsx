import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppProviders } from '../../tests/AppProviders.jsx';
import HomePage from './HomePage.jsx';

function jsonResponse(status, payload) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload };
}

function apiProperty(n, overrides = {}) {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    reference: `RS-200${n}`,
    title: `API Residence ${n}`,
    type: 'Apartment / Flat',
    area: 'East Legon',
    city: 'Accra',
    monthlyRent: 3200,
    bedrooms: 1,
    bathrooms: 1,
    advanceMonths: 6,
    status: 'verified',
    inspectedAt: '2026-11-06T00:00:00.000Z',
    landlord: { name: 'K. Mensah', idChecked: true, rating: 4.9, reviewCount: 14 },
    trust: { score: 91, band: 'Low', factors: [] },
    ...overrides,
  };
}

const API_PAGE = {
  data: [
    apiProperty(1),
    apiProperty(2, { status: 'rejected', title: 'Rejected Residence' }),
    apiProperty(3),
    apiProperty(4),
    apiProperty(5),
  ],
  pagination: { page: 1, pageSize: 12, totalItems: 9, totalPages: 1 },
};

let propertiesResponse;
let fetchMock;

beforeEach(() => {
  propertiesResponse = () => Promise.resolve(jsonResponse(200, API_PAGE));
  fetchMock = vi.fn((url) => {
    if (String(url).startsWith('/api/properties')) return propertiesResponse();
    return Promise.resolve(
      jsonResponse(401, { error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="route">{location.pathname + location.search}</span>;
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AppProviders>
        <HomePage />
        <LocationProbe />
      </AppProviders>
    </MemoryRouter>,
  );
}

test('hero and search are present', () => {
  renderHome();
  expect(screen.getByText(/only verified listings are published/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /find verified rentals you can trust/i })).toBeInTheDocument();
  expect(screen.getByText(/every home physically inspected, landlord identity checked/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/location/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/property type/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/monthly budget/i)).toBeInTheDocument();
  expect(screen.getByText(/100% in-person inspected/i)).toBeInTheDocument();
  expect(screen.getByText('6-month advance policy')).toBeInTheDocument();
  expect(screen.getByText(/landlord identity checked in person/i)).toBeInTheDocument();
});

test('search navigates to browse with filters', async () => {
  renderHome();
  await userEvent.selectOptions(screen.getByLabelText(/location/i), 'East Legon, Accra');
  await userEvent.selectOptions(screen.getByLabelText(/property type/i), 'Apartment / Flat');
  await userEvent.click(screen.getByRole('button', { name: /^search$/i }));
  const route = screen.getByTestId('route');
  expect(route).toHaveTextContent('/browse');
  expect(route).toHaveTextContent('area=East+Legon');
  expect(route).toHaveTextContent('type=Apartment+%2F+Flat');
  expect(route).toHaveTextContent('maxPrice=4000');
});

test('trust, showcase and verification sections use the supplied copy', () => {
  renderHome();
  expect(screen.getByRole('heading', { name: /rent with more confidence/i })).toBeInTheDocument();
  expect(screen.getByText(/three layers of checks before you commit a cedi/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /never pay viewing fees to unverified agents/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /featured rentals/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /view all verified properties/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /how verification works/i })).toBeInTheDocument();
  expect(screen.getAllByRole('heading', { name: /submit|inspect|verify/i }).length).toBeGreaterThanOrEqual(3);
});

test('featured cards show a skeleton, then verified listings from the API', async () => {
  // Featured rentals and the area panels each request listings.
  const pending = [];
  propertiesResponse = () => new Promise((r) => { pending.push(r); });
  renderHome();
  expect(screen.getByRole('status', { name: /loading featured rentals/i })).toBeInTheDocument();
  expect(screen.queryByText('Charity Court Studio Residence')).not.toBeInTheDocument();

  pending.forEach((release) => release(jsonResponse(200, API_PAGE)));
  expect(await screen.findByText('API Residence 1')).toBeInTheDocument();
  expect(screen.queryByRole('status', { name: /loading featured rentals/i })).not.toBeInTheDocument();
  expect(screen.getByText('API Residence 3')).toBeInTheDocument();
  expect(screen.getByText('API Residence 4')).toBeInTheDocument();
  expect(screen.queryByText('API Residence 5')).not.toBeInTheDocument();
  expect(screen.queryByText('Rejected Residence')).not.toBeInTheDocument();
  expect(screen.getAllByText('Trust score 91 · Low risk')).toHaveLength(3);
  expect(screen.getByText('9 inspected listings')).toBeInTheDocument();
});

test('featured listings show an error state whose retry refetches', async () => {
  propertiesResponse = () =>
    Promise.resolve(
      jsonResponse(503, { error: { code: 'PROPERTY_UNAVAILABLE', message: 'Property storage is not configured.' } }),
    );
  renderHome();
  const alert = await screen.findByRole('alert');
  propertiesResponse = () => Promise.resolve(jsonResponse(200, API_PAGE));
  await userEvent.click(within(alert).getByRole('button', { name: /try again/i }));
  expect(await screen.findByText('API Residence 1')).toBeInTheDocument();
});

test('featured listings show an empty state when none are verified', async () => {
  propertiesResponse = () =>
    Promise.resolve(jsonResponse(200, { data: [], pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 } }));
  renderHome();
  expect(await screen.findByRole('heading', { name: 'No homes match yet' })).toBeInTheDocument();
});

test('final call to action links to browse and listing submission', () => {
  renderHome();
  expect(screen.getByRole('link', { name: 'Browse All Listings' })).toHaveAttribute('href', '/browse');
  expect(screen.getByRole('link', { name: 'List a Property' })).toHaveAttribute('href', '/landlord/submit');
});

test('the walk shows what was checked at each stop, labelled as a sample', async () => {
  renderHome();
  const walk = screen.getByRole('region', { name: /every room, checked before you visit/i });
  expect(within(walk).getAllByText('Landlord ID checked in person').length).toBeGreaterThan(0);
  expect(within(walk).getAllByText('Advance within six months').length).toBeGreaterThan(0);
  expect(within(walk).getByText(/sample listing, illustrative photos/i)).toBeInTheDocument();
  expect(within(walk).getByRole('link', { name: /browse verified homes/i })).toHaveAttribute('href', '/browse');
});

test('area panels link to Browse filtered by area, from verified listings only', async () => {
  propertiesResponse = () => Promise.resolve(jsonResponse(200, {
    ...API_PAGE,
    data: [
      apiProperty(1, { area: 'Madina', monthlyRent: 2400 }),
      apiProperty(2, { area: 'Madina', monthlyRent: 1800 }),
      apiProperty(3, { area: 'Spintex', status: 'rejected' }),
    ],
  }));
  renderHome();
  const areas = await screen.findByRole('region', { name: /explore by area/i });
  const madina = await within(areas).findByRole('link', { name: /madina/i });
  expect(madina).toHaveAttribute('href', '/browse?area=Madina');
  expect(madina).toHaveTextContent('2 verified homes');
  expect(madina).toHaveTextContent(/from GH₵ 1,800/);
  expect(within(areas).queryByRole('link', { name: /spintex/i })).not.toBeInTheDocument();
});

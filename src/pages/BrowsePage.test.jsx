import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppProviders } from '../../tests/AppProviders.jsx';
import BrowsePage from './BrowsePage.jsx';

function jsonResponse(status, payload) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload };
}

function unauthorised() {
  return jsonResponse(401, {
    error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
  });
}

function apiProperty(n, overrides = {}) {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    reference: `RS-300${n}`,
    title: `API Residence ${n}`,
    type: 'Apartment / Flat',
    area: 'East Legon',
    city: 'Accra',
    monthlyRent: 3200 + n * 100,
    bedrooms: 2,
    bathrooms: 1,
    advanceMonths: 6,
    status: 'verified',
    inspectedAt: '2026-11-06T00:00:00.000Z',
    landlord: { name: 'K. Mensah', idChecked: true, rating: 4.9, reviewCount: 14 },
    trust: { score: 91, band: 'Low', factors: [] },
    ...overrides,
  };
}

const PAGE_ONE = {
  data: [apiProperty(1), apiProperty(2)],
  pagination: { page: 1, pageSize: 12, totalItems: 14, totalPages: 2 },
  facets: {
    areas: [
      { value: 'East Legon', count: 9 },
      { value: 'Madina / Zongo Junction', count: 5 },
    ],
    types: { 'Apartment / Flat': 14 },
  },
};

let listResponse;
let fetchMock;

beforeEach(() => {
  listResponse = () => Promise.resolve(jsonResponse(200, PAGE_ONE));
  fetchMock = vi.fn((url) => {
    const target = String(url);
    if (target === '/api/auth/me') return Promise.resolve(unauthorised());
    if (target.startsWith('/api/properties')) return listResponse(target);
    return Promise.reject(new Error(`Unexpected request ${target}`));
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

function renderBrowse(route = '/browse') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders>
        <BrowsePage />
        <LocationProbe />
      </AppProviders>
    </MemoryRouter>,
  );
}

function lastPropertiesCall() {
  const calls = fetchMock.mock.calls
    .map(([url]) => String(url))
    .filter((url) => url.startsWith('/api/properties'));
  return new URL(`http://localhost${calls[calls.length - 1]}`);
}

test('shows a skeleton, then API rentals and filter controls', async () => {
  renderBrowse();
  expect(screen.getByRole('status', { name: /loading rental listings/i })).toBeInTheDocument();
  expect(await screen.findByText('API Residence 1')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /rental listings in greater accra/i })).toBeInTheDocument();
  expect(screen.getByText(/showing 14 rentals/i)).toBeInTheDocument();
  expect(screen.getByText(/showing 1 - 12 of 14 rentals/i)).toBeInTheDocument();
  expect(screen.getByRole('group', { name: /property type/i })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: /area \/ neighborhood/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/sort by/i)).toBeInTheDocument();
  expect(screen.queryByRole('status', { name: /loading rental listings/i })).not.toBeInTheDocument();
});

test('URL filters map to API query parameters', async () => {
  renderBrowse('/browse?area=East+Legon&type=Apartment+%2F+Flat&maxPrice=4000&bedrooms=2&verification=idChecked&maxRisk=mediumLow&sort=trustDesc&page=2');
  await screen.findByText('API Residence 1');

  const call = lastPropertiesCall();
  expect(call.searchParams.get('area')).toBe('East Legon');
  expect(call.searchParams.get('type')).toBe('Apartment / Flat');
  expect(call.searchParams.get('maxPrice')).toBe('4000');
  expect(call.searchParams.get('bedrooms')).toBe('2');
  expect(call.searchParams.get('verification')).toBe('id_checked');
  expect(call.searchParams.get('maxRisk')).toBe('medium');
  expect(call.searchParams.get('sort')).toBe('trust_desc');
  expect(call.searchParams.get('page')).toBe('2');
});

test('changing a filter updates the URL, resets the page and refetches', async () => {
  renderBrowse('/browse?page=2');
  await screen.findByText('API Residence 1');

  await userEvent.click(screen.getByRole('radio', { name: /self-contained house/i }));

  await waitFor(() => {
    expect(screen.getByTestId('route')).toHaveTextContent('type=Self-Contained+House');
  });
  expect(screen.getByTestId('route')).not.toHaveTextContent('page=2');
  await waitFor(() => {
    expect(lastPropertiesCall().searchParams.get('type')).toBe('Self-Contained House');
  });
});

test('zero results render an actionable empty state', async () => {
  listResponse = () =>
    Promise.resolve(
      jsonResponse(200, {
        data: [],
        pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
        facets: { areas: [], types: {} },
      }),
    );
  renderBrowse('/browse?maxPrice=1');
  expect(await screen.findByRole('heading', { name: /no homes match yet/i })).toBeInTheDocument();

  listResponse = () => Promise.resolve(jsonResponse(200, PAGE_ONE));
  await userEvent.click(screen.getByRole('button', { name: /clear filters and search/i }));
  expect(await screen.findByText('API Residence 1')).toBeInTheDocument();
});

test('failed fetch renders an error state whose retry refetches', async () => {
  listResponse = () =>
    Promise.resolve(
      jsonResponse(503, {
        error: { code: 'PROPERTY_UNAVAILABLE', message: 'Property storage is not configured.' },
      }),
    );
  renderBrowse();

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(/rental listings could not be loaded/i);
  expect(alert).toHaveTextContent(/property storage is not configured/i);

  listResponse = () => Promise.resolve(jsonResponse(200, PAGE_ONE));
  await userEvent.click(within(alert).getByRole('button', { name: /try again/i }));
  expect(await screen.findByText('API Residence 1')).toBeInTheDocument();
});

test('pagination actions change the page query parameter', async () => {
  renderBrowse();
  await screen.findByText('API Residence 1');

  await userEvent.click(screen.getByRole('button', { name: /next page/i }));
  await waitFor(() => expect(screen.getByTestId('route')).toHaveTextContent('page=2'));
  expect(lastPropertiesCall().searchParams.get('page')).toBe('2');
});

test('sort control sends the API sort value', async () => {
  renderBrowse();
  await screen.findByText('API Residence 1');

  await userEvent.selectOptions(screen.getByLabelText(/sort by/i), 'priceAsc');
  await waitFor(() => expect(lastPropertiesCall().searchParams.get('sort')).toBe('price_asc'));
});

test('filter facet options come from the API facets, not only the current page', async () => {
  renderBrowse();
  await screen.findByText('API Residence 1');

  expect(screen.getByRole('checkbox', { name: /madina \/ zongo junction \(5\)/i })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: /apartment \/ flat \(14\)/i })).toBeInTheDocument();
});

test('an out-of-range page is corrected to the last available page', async () => {
  renderBrowse('/browse?page=5');
  await screen.findByText('API Residence 1');

  await waitFor(() => expect(screen.getByTestId('route')).toHaveTextContent('page=2'));
  await waitFor(() => expect(lastPropertiesCall().searchParams.get('page')).toBe('2'));
});

test('the empty-state budget action clears price filters instead of forcing an invalid range', async () => {
  listResponse = () =>
    Promise.resolve(
      jsonResponse(200, {
        data: [],
        pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
        facets: { areas: [], types: {} },
      }),
    );
  renderBrowse('/browse?minPrice=7000&maxPrice=8000');
  await screen.findByRole('heading', { name: /no homes match yet/i });

  listResponse = () => Promise.resolve(jsonResponse(200, PAGE_ONE));
  await userEvent.click(screen.getByRole('button', { name: /increase your budget range/i }));

  await waitFor(() =>
    expect(screen.getByTestId('route')).not.toHaveTextContent(/minPrice|maxPrice/),
  );
  expect(lastPropertiesCall().searchParams.get('maxPrice')).toBeNull();
});

test('a page link is not corrected using the previous query pagination', async () => {
  const onePage = { ...PAGE_ONE, pagination: { page: 1, pageSize: 12, totalItems: 2, totalPages: 1 } };
  listResponse = (target) =>
    Promise.resolve(jsonResponse(200, target.includes('area=') ? onePage : PAGE_ONE));
  render(
    <MemoryRouter initialEntries={['/browse?area=East+Legon']}>
      <AppProviders>
        <BrowsePage />
        <Link to="/browse?page=2">All listings, page 2</Link>
        <LocationProbe />
      </AppProviders>
    </MemoryRouter>,
  );
  await screen.findByText(/showing 2 rentals/i);

  await userEvent.click(screen.getByRole('link', { name: 'All listings, page 2' }));

  expect(await screen.findByText(/showing 14 rentals/i)).toBeInTheDocument();
  expect(screen.getByTestId('route')).toHaveTextContent('/browse?page=2');
});

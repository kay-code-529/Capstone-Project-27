import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { apiUser, failure, listOf, renderAt, stubApi } from '../../../tests/stubApi.jsx';
import HandoverPage from './HandoverPage.jsx';
import RenterDashboardPage from './RenterDashboardPage.jsx';
import ReportPage, { LandlordCasesPage } from './ReportPage.jsx';
import RequestsPage from './RequestsPage.jsx';

const HOME = {
  id: 'p-1',
  propertyId: 'p-1',
  reference: 'RS-1',
  title: 'API Saved Home',
  type: 'Apartment / Flat',
  area: 'East Legon',
  city: 'Accra',
  monthlyRent: 3200,
  bedrooms: 2,
  bathrooms: 1,
  advanceMonths: 6,
  status: 'verified',
  landlord: { name: 'K. Mensah', idChecked: true },
  trust: { score: 100, band: 'Low', factors: [] },
};

function viewing(overrides = {}) {
  return {
    id: 'v-1',
    propertyId: 'p-1',
    preferredDate: '2030-01-05',
    preferredTime: '10:00',
    phone: '0245550187',
    message: null,
    status: 'pending',
    property: { id: 'p-1', reference: 'RS-1', title: 'API Saved Home', area: 'East Legon' },
    ...overrides,
  };
}

const SIMULATION = {
  id: 's-1',
  reference: 'SIM-1',
  propertyId: 'p-1',
  amount: 19200,
  status: 'deposit_held',
  moneyCollected: false,
  checks: {
    'Premises match the listing': false,
    'Keys collected': false,
    'Utilities working': false,
    'Inventory complete': false,
    'No damage observed': false,
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('renter dashboard', () => {
  test('shows saved homes and server request statuses', async () => {
    stubApi(apiUser('renter'), {
      'GET /api/renter/saved': listOf([HOME]),
      'GET /api/viewing-requests': listOf([viewing({ status: 'confirmed' })]),
    });
    renderAt('/renter', '/renter', <RenterDashboardPage />);

    expect(await screen.findByRole('heading', { name: 'API Saved Home' })).toBeInTheDocument();
    expect(await screen.findByText('Confirmed • Meeting details available')).toBeInTheDocument();
  });

  test('shows empty states when the API has no records', async () => {
    stubApi(apiUser('renter'), {
      'GET /api/renter/saved': listOf([]),
      'GET /api/viewing-requests': listOf([]),
    });
    renderAt('/renter', '/renter', <RenterDashboardPage />);

    expect(await screen.findByText(/no saved properties yet/i)).toBeInTheDocument();
    expect(await screen.findByText(/no viewing requests yet/i)).toBeInTheDocument();
  });

  test('a failed read shows an error with retry', async () => {
    let fail = true;
    stubApi(apiUser('renter'), {
      'GET /api/renter/saved': () => (fail ? failure(503, 'SAVED_PROPERTIES_UNAVAILABLE', 'Down.') : listOf([HOME])),
      'GET /api/viewing-requests': listOf([]),
    });
    renderAt('/renter', '/renter', <RenterDashboardPage />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('SAVED_PROPERTIES_UNAVAILABLE');
    fail = false;
    await userEvent.click(within(alert).getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { name: 'API Saved Home' })).toBeInTheDocument();
  });
});

describe('viewing requests', () => {
  test('cancel and reschedule go through the API, and closed requests offer neither', async () => {
    let row = viewing();
    const calls = stubApi(apiUser('renter'), {
      'GET /api/viewing-requests': () => listOf([row, viewing({ id: 'v-2', status: 'declined' })]),
      'PATCH /api/viewing-requests/v-1/reschedule': (body) => {
        row = viewing({ status: 'rescheduled', preferredDate: body.preferredDate });
        return { request: row };
      },
      'PATCH /api/viewing-requests/v-1/cancel': () => {
        row = viewing({ status: 'cancelled' });
        return { request: row };
      },
    });
    renderAt('/renter/requests', '/renter/requests', <RequestsPage />);

    expect(await screen.findAllByRole('button', { name: /cancel viewing/i })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: /reschedule viewing/i }));
    fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: '2020-01-01' } });
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(screen.getByText(/choose a future date/i)).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'PATCH')).toBe(false);

    fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: '2030-02-02' } });
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/2030-02-02/)).toBeInTheDocument();
    expect(calls.find((call) => call.path.endsWith('/reschedule')).body).toEqual({
      preferredDate: '2030-02-02',
      preferredTime: '10:00',
    });

    await userEvent.click(screen.getByRole('button', { name: /cancel viewing/i }));
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
  });
});

describe('reports', () => {
  test('a report is stored by the API and shows its case reference', async () => {
    const reports = [];
    const calls = stubApi(apiUser('renter'), {
      'GET /api/renter/saved': listOf([HOME]),
      'GET /api/viewing-requests': listOf([]),
      'GET /api/reports': () => listOf(reports),
      'POST /api/reports': (body) => {
        const report = { id: 'r-1', caseRef: 'RS-CASE-9', status: 'awaiting_review', ...body };
        reports.push(report);
        return { status: 201, payload: { report } };
      },
    });
    renderAt('/renter/reports', '/renter/reports', <ReportPage />);

    await screen.findByRole('option', { name: 'API Saved Home' });
    await userEvent.selectOptions(screen.getByLabelText(/related listing/i), 'p-1');
    await userEvent.type(screen.getByLabelText(/what happened\?/i), 'The meter does not match.');
    await userEvent.click(screen.getByRole('button', { name: /submit report/i }));

    expect(await screen.findByText(/your case has been saved for review/i)).toBeInTheDocument();
    expect((await screen.findAllByText(/RS-CASE-9/)).length).toBeGreaterThan(0);
    expect(calls.find((call) => call.method === 'POST').body).toMatchObject({
      propertyId: 'p-1',
      description: 'The meter does not match.',
      contactEmail: 'renter@example.com',
    });
  });
});

describe('landlord cases', () => {
  test('a landlord can open a dispute about their own listing and sees the outcome', async () => {
    const calls = stubApi(apiUser('landlord'), {
      'GET /api/properties/mine': listOf([{ id: 'p-7', title: 'My Flat' }]),
      'GET /api/reports': listOf([{ id: 'r-2', caseRef: 'RS-CASE-2', issueType: 'Dispute about tenancy terms', status: 'resolved', adminNote: 'Both sides agreed the terms.' }]),
      'POST /api/reports': (body) => ({ status: 201, payload: { report: { id: 'r-3', caseRef: 'RS-CASE-3', status: 'awaiting_review', ...body } } }),
    });
    renderAt('/landlord/cases', '/landlord/cases', <LandlordCasesPage />);

    expect(await screen.findByText(/Both sides agreed the terms/)).toBeInTheDocument();
    const issue = screen.getByLabelText(/issue type/i);
    expect(within(issue).queryByRole('option', { name: 'Duplicate listing' })).not.toBeInTheDocument();
    await screen.findByRole('option', { name: 'My Flat' });
    await userEvent.selectOptions(screen.getByLabelText(/related listing/i), 'p-7');
    await userEvent.selectOptions(issue, 'Dispute about a deposit or advance');
    await userEvent.type(screen.getByLabelText(/what happened\?/i), 'The tenant disputes the advance.');
    await userEvent.click(screen.getByRole('button', { name: /open case/i }));

    expect(await screen.findByText(/your case has been saved for review/i)).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST').body).toMatchObject({
      propertyId: 'p-7',
      issueType: 'Dispute about a deposit or advance',
    });
  });
});

describe('handover simulation', () => {
  test('a retry after a lost response reuses the idempotency key', async () => {
    let attempt = 0;
    const simulations = [];
    const calls = stubApi(apiUser('renter'), {
      'GET /api/viewing-requests': listOf([viewing({ status: 'confirmed' })]),
      'GET /api/escrow-simulations': () => listOf(simulations),
      'POST /api/escrow-simulations': () => {
        attempt += 1;
        if (attempt === 1) return failure(503, 'ESCROW_UNAVAILABLE', 'Connection lost.');
        simulations.push(SIMULATION);
        return { status: 201, payload: { simulation: SIMULATION } };
      },
    });
    renderAt('/renter/handover', '/renter/handover', <HandoverPage />);

    await userEvent.click(await screen.findByRole('button', { name: /start hold simulation/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ESCROW_UNAVAILABLE');
    await userEvent.click(screen.getByRole('button', { name: /start hold simulation/i }));
    expect(await screen.findByRole('heading', { name: /walkthrough checks/i })).toBeInTheDocument();

    const keys = calls
      .filter((call) => call.method === 'POST')
      .map((call) => call.headers['Idempotency-Key']);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  test('move-in needs all five checks before the API is called', async () => {
    let simulation = SIMULATION;
    const calls = stubApi(apiUser('renter'), {
      'GET /api/viewing-requests': listOf([]),
      'GET /api/escrow-simulations': () => listOf([simulation]),
      'PATCH /api/escrow-simulations/s-1/walkthrough': (body) => {
        simulation = { ...simulation, status: 'walkthrough_in_progress', checks: body.checks };
        return { simulation };
      },
      'PATCH /api/escrow-simulations/s-1/handover': () => {
        simulation = { ...simulation, status: 'funds_released' };
        return { simulation };
      },
    });
    renderAt('/renter/handover', '/renter/handover', <HandoverPage />);

    await userEvent.click(await screen.findByRole('button', { name: /save walkthrough checks/i }));
    expect(screen.getByText(/all five walkthrough checks are required/i)).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'PATCH')).toBe(false);

    for (const box of screen.getAllByRole('checkbox')) await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: /save walkthrough checks/i }));
    await userEvent.click(await screen.findByRole('button', { name: /confirm walkthrough and move-in/i }));
    expect(await screen.findByText(/move-in complete/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/no real transaction has taken place/i)).toBeInTheDocument());
  });
});

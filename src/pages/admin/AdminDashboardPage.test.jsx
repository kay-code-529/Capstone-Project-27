import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { apiUser, failure, listOf, renderAt, stubApi } from '../../../tests/stubApi.jsx';
// Loads Recharts up front so the page's lazy chart cannot eat a test's timeout.
import '../../components/admin/CountChart.jsx';
import AdminDashboardPage from './AdminDashboardPage.jsx';

const PENDING = { id: 'p-1', reference: 'RS-1', title: 'Pending Home', advanceMonths: 6, duplicateFlag: false };

function overview(overrides = {}) {
  return {
    counts: {
      properties: 41,
      pendingVerification: 1,
      openDuplicates: 1,
      highRisk: 7,
      openReports: 2,
      viewingRequests: 13,
    },
    byStatus: { verified: 29, inspection_complete: 1, submitted: 11 },
    byRisk: { Low: 34, Medium: 4, High: 3, 'Not assessed': 0 },
    pendingVerification: [PENDING],
    openDuplicates: [
      {
        id: 'd-1',
        reason: 'Same caretaker phone.',
        property: { id: 'p-2', reference: 'RS-901', title: 'Flat A' },
        matchedProperty: { id: 'p-3', reference: 'RS-902', title: 'Flat B' },
      },
    ],
    highRisk: [
      {
        property: { id: 'p-4', reference: 'RS-771', title: 'Risky Home', area: 'Dansoman', monthlyRent: 1200 },
        trust: {
          score: 45,
          band: 'High',
          factors: [{ label: 'Advance policy', deduction: 30, detail: '24 months requested' }],
        },
      },
    ],
    ...overrides,
  };
}

const REPORT = {
  id: 'r-1',
  caseRef: 'RS-CASE-1',
  issueType: 'Identity concern',
  description: 'Unclear owner.',
  status: 'awaiting_review',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function routes(overrides = {}) {
  return {
    'GET /api/admin/overview': overview(),
    'GET /api/reports': listOf([REPORT]),
    ...overrides,
  };
}

test('overview counts and chart values come from the API', async () => {
  stubApi(apiUser('admin'), routes());
  renderAt('/admin', '/admin', <AdminDashboardPage />);

  const portfolio = await screen.findByRole('region', { name: /portfolio overview/i });
  expect(within(portfolio).getByText('41')).toBeInTheDocument();
  expect(within(portfolio).getByText('verified (71%)')).toBeInTheDocument();
  expect(within(portfolio).getByText('13')).toBeInTheDocument();

  const status = screen.getByRole('table', { name: /listings by status/i });
  expect(within(status).getByRole('row', { name: /verified 29/i })).toBeInTheDocument();
  const risk = screen.getByRole('table', { name: /listings by risk/i });
  expect(within(risk).getByRole('row', { name: /high 3/i })).toBeInTheDocument();
});

test('verifying refreshes the queue, and a refusal is shown', async () => {
  let refuse = true;
  let current = overview();
  stubApi(apiUser('admin'), routes({
    'GET /api/admin/overview': () => current,
    'POST /api/admin/properties/p-1/verify': () => {
      if (refuse) return failure(409, 'INVALID_STATE', 'Verification is blocked.');
      current = overview({ pendingVerification: [] });
      return { property: { id: 'p-1', status: 'verified' } };
    },
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);

  await userEvent.click(await screen.findByRole('button', { name: /verify listing/i }));
  expect(await screen.findByText(/verification is blocked/i)).toBeInTheDocument();
  refuse = false;
  await userEvent.click(screen.getByRole('button', { name: /verify listing/i }));
  expect(await screen.findByText(/no listings awaiting final verification/i)).toBeInTheDocument();
});

test('a policy-blocked listing cannot be verified from the page', async () => {
  stubApi(apiUser('admin'), routes({
    'GET /api/admin/overview': overview({ pendingVerification: [{ ...PENDING, advanceMonths: 24 }] }),
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);
  expect(await screen.findByRole('button', { name: /verify listing/i })).toBeDisabled();
});

test('reject, duplicate and high-risk decisions need a recorded reason', async () => {
  const calls = stubApi(apiUser('admin'), routes({
    'POST /api/admin/properties/p-1/reject': { property: { id: 'p-1' } },
    'POST /api/admin/duplicates/d-1/resolve': { duplicate: { id: 'd-1' } },
    'POST /api/admin/high-risk/p-4/resolve': { property: { id: 'p-4' } },
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);

  const steps = [
    ['Reason for Pending Home', /reject listing/i, '/api/admin/properties/p-1/reject', { reason: 'Because.' }],
    ['Reason for RS-901', /keep both/i, '/api/admin/duplicates/d-1/resolve', { decision: 'KEEP_BOTH', reason: 'Because.' }],
    ['Reason for Risky Home', /mark reviewed/i, '/api/admin/high-risk/p-4/resolve', { reason: 'Because.' }],
  ];
  for (const [label, button, path, body] of steps) {
    const field = await screen.findByLabelText(label);
    await userEvent.click(screen.getByRole('button', { name: button }));
    expect(calls.some((call) => call.path === path)).toBe(false);
    await userEvent.type(field, 'Because.');
    await userEvent.click(screen.getByRole('button', { name: button }));
    await waitFor(() => expect(calls.find((call) => call.path === path)?.body).toEqual(body));
  }
});

test('a report status change is sent to the API', async () => {
  const calls = stubApi(apiUser('admin'), routes({
    'PATCH /api/reports/r-1/status': { report: { ...REPORT, status: 'resolved' } },
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);
  await userEvent.selectOptions(await screen.findByLabelText(/status for RS-CASE-1/i), 'resolved');
  await userEvent.click(screen.getByRole('button', { name: /save case/i }));
  expect(await screen.findByText(/record the outcome before closing a case/i)).toBeInTheDocument();
  expect(calls.some((call) => call.method === 'PATCH')).toBe(false);

  await userEvent.type(screen.getByLabelText(/outcome note for RS-CASE-1/i), 'Owner confirmed in person.');
  await userEvent.click(screen.getByRole('button', { name: /save case/i }));
  await waitFor(() =>
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ status: 'resolved', note: 'Owner confirmed in person.' }));
});

test('cases are grouped by category and policy alerts are listed', async () => {
  stubApi(apiUser('admin'), routes({
    'GET /api/admin/overview': overview({
      policyAlerts: [{ kind: 'advance', property: { id: 'p-9', reference: 'RS-909', title: 'Long Advance Flat' }, message: 'Requests 12 months of advance, above the 6-month policy.' }],
    }),
    'GET /api/reports': listOf([
      REPORT,
      { id: 'r-2', caseRef: 'RS-CASE-2', issueType: 'Dispute about tenancy terms', category: 'dispute', description: 'Terms changed.', status: 'in_review' },
    ]),
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);

  const alerts = await screen.findByRole('region', { name: /policy alerts/i });
  expect(within(alerts).getByText(/Long Advance Flat/)).toBeInTheDocument();
  expect(await screen.findByText(/RS-CASE-1 • Identity concern/)).toBeInTheDocument();
  expect(screen.queryByText(/RS-CASE-2 • /)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: /disputes/i }));
  expect(await screen.findByText(/RS-CASE-2 • /)).toBeInTheDocument();
});

test('an overview failure shows an error instead of zeros', async () => {
  stubApi(apiUser('admin'), routes({ 'GET /api/admin/overview': failure(503, 'WORKFLOW_UNAVAILABLE', 'Down.') }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);
  expect(await screen.findByText(/WORKFLOW_UNAVAILABLE/)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: /portfolio overview/i })).not.toBeInTheDocument();
});

test('verifying a listing confirms the decision', async () => {
  stubApi(apiUser('admin'), routes({
    'POST /api/admin/properties/p-1/verify': { property: { ...PENDING, status: 'verified' } },
  }));
  renderAt('/admin', '/admin', <AdminDashboardPage />);
  await userEvent.click(await screen.findByRole('button', { name: /verify listing/i }));
  expect(await screen.findByText(/RS-1 • Pending Home is verified/)).toBeInTheDocument();
});

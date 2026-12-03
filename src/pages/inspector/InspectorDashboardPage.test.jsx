import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { apiUser, failure, listOf, renderAt, stubApi } from '../../../tests/stubApi.jsx';
import InspectionPage from './InspectionPage.jsx';
import InspectorDashboardPage from './InspectorDashboardPage.jsx';

const PROPERTY = {
  id: 'p-1',
  reference: 'RS-442',
  title: 'API Inspection Home',
  area: 'East Legon',
  city: 'Accra',
  monthlyRent: 3200,
  advanceMonths: 6,
  duplicateFlag: false,
  status: 'inspection_scheduled',
};
const INSPECTION = {
  id: 'i-1',
  propertyId: 'p-1',
  status: 'scheduled',
  notes: null,
  items: {},
  property: PROPERTY,
};
const COMPLETE = 'POST /api/inspections/i-1/complete';

afterEach(() => {
  vi.unstubAllGlobals();
});

async function tickAll() {
  for (const box of await screen.findAllByRole('checkbox')) await userEvent.click(box);
}

test('lists assigned inspections and claims a submitted listing', async () => {
  const calls = stubApi(apiUser('inspector'), {
    'GET /api/inspections': listOf([INSPECTION]),
    'GET /api/inspections/queue': listOf([{ ...PROPERTY, id: 'p-2', title: 'Waiting Home', status: 'submitted' }]),
    'POST /api/inspections': { status: 201, payload: { inspection: { ...INSPECTION, id: 'i-2' } } },
  });
  renderAt('/inspector', '/inspector', <InspectorDashboardPage />,
    <Route path="/inspector/:id" element={<p>inspection page</p>} />);

  expect(await screen.findByText(/API Inspection Home/)).toBeInTheDocument();
  expect(await screen.findByText(/Waiting Home/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /schedule inspection/i }));
  expect(await screen.findByText('inspection page')).toBeInTheDocument();
  expect(calls.find((call) => call.method === 'POST').body).toEqual({ propertyId: 'p-2' });
});

test('fewer than five checks or empty notes block approval without an API call', async () => {
  const calls = stubApi(apiUser('inspector'), { 'GET /api/inspections/i-1': { inspection: INSPECTION } });
  renderAt('/inspector/i-1', '/inspector/:id', <InspectionPage />);

  const all = await screen.findAllByRole('checkbox');
  // Five on-site checks, then the in-person ID confirmation.
  expect(all).toHaveLength(6);
  const boxes = all.slice(0, 5);
  await userEvent.click(all[5]);
  const approve = screen.getByRole('button', { name: /approve and send to admin/i });

  for (const box of boxes.slice(0, 4)) await userEvent.click(box);
  await userEvent.type(screen.getByLabelText(/inspector notes/i), 'Checked on site.');
  await userEvent.click(approve);
  expect(screen.getByText(/all five checks, the landlord ID confirmation and inspection notes are required/i)).toBeInTheDocument();

  await userEvent.click(boxes[4]);
  await userEvent.clear(screen.getByLabelText(/inspector notes/i));
  await userEvent.type(screen.getByLabelText(/inspector notes/i), '   ');
  await userEvent.click(approve);
  expect(calls.some((call) => call.method === 'POST')).toBe(false);
});

test('a complete checklist goes to admin review, not to verified', async () => {
  const calls = stubApi(apiUser('inspector'), {
    'GET /api/inspections/i-1': { inspection: INSPECTION },
    [COMPLETE]: { inspection: { ...INSPECTION, status: 'completed' } },
  });
  renderAt('/inspector/i-1', '/inspector/:id', <InspectionPage />);
  await tickAll();
  await userEvent.type(screen.getByLabelText(/inspector notes/i), 'All checks passed on site.');
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));

  expect(await screen.findByText(/sent to administrator for final verification/i)).toBeInTheDocument();
  const { body } = calls.find((call) => call.method === 'POST');
  expect(Object.values(body.items)).toEqual([true, true, true, true, true]);
  expect(body.landlordIdSeen).toBe(true);
  expect(screen.queryByRole('button', { name: /^verify/i })).not.toBeInTheDocument();
});

test('a policy refusal from the server is shown and nothing is marked approved', async () => {
  stubApi(apiUser('inspector'), {
    'GET /api/inspections/i-1': { inspection: { ...INSPECTION, property: { ...PROPERTY, advanceMonths: 24 } } },
    [COMPLETE]: failure(422, 'VALIDATION_FAILED', 'Request validation failed.', [
      { field: 'Advance within the 6-month advance policy', message: 'The listing requests 24 months.' },
    ]),
  });
  renderAt('/inspector/i-1', '/inspector/:id', <InspectionPage />);
  await tickAll();
  await userEvent.type(screen.getByLabelText(/inspector notes/i), 'Checked.');
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));

  expect(await screen.findByText(/the listing requests 24 months/i)).toBeInTheDocument();
  expect(screen.queryByText(/inspection approved/i)).not.toBeInTheDocument();
});

test('requesting changes needs a reason', async () => {
  const calls = stubApi(apiUser('inspector'), {
    'GET /api/inspections/i-1': { inspection: INSPECTION },
    'POST /api/inspections/i-1/request-changes': { inspection: { ...INSPECTION, status: 'changes_requested' } },
  });
  renderAt('/inspector/i-1', '/inspector/:id', <InspectionPage />);

  await userEvent.click(await screen.findByRole('button', { name: /request changes/i }));
  expect(screen.getByText(/a reason is required/i)).toBeInTheDocument();
  expect(calls.some((call) => call.method === 'POST')).toBe(false);
  await userEvent.type(screen.getByLabelText(/request changes reason/i), 'Advance too long.');
  await userEvent.click(screen.getByRole('button', { name: /request changes/i }));
  expect(await screen.findByText(/cannot be verified yet/i)).toBeInTheDocument();
});

test('a finished inspection is read-only', async () => {
  stubApi(apiUser('inspector'), {
    'GET /api/inspections/i-1': { inspection: { ...INSPECTION, status: 'completed', notes: 'Done.' } },
  });
  renderAt('/inspector/i-1', '/inspector/:id', <InspectionPage />);
  expect(await screen.findByText(/inspection approved/i)).toBeInTheDocument();
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
});

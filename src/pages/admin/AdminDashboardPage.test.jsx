import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import { appReducer, initialAppState } from '../../state/reducer.js';
import A from '../../state/actions.js';
import AdminDashboardPage from './AdminDashboardPage.jsx';

test('admin can verify an inspection-complete policy-compliant listing', () => {
  const allTrue = { premisesMatchPhotos: true, utilitiesConfirmed: true, landlordIdChecked: true, advanceWithinPolicy: true, noDuplicateListing: true };
  const seed = {
    ...initialAppState,
    properties: initialAppState.properties.map((p) => (p.id === 'RS-771' ? { ...p, advanceMonths: 6 } : p)),
  };
  const inspected = appReducer(seed, { type: A['INSPECTION/COMPLETE'], id: 'RS-771', actorRole: 'inspector', items: allTrue, notes: 'All verified on site.' });
  const verified = appReducer(inspected, { type: A['ADMIN/VERIFY'], id: 'RS-771', actorRole: 'admin' });
  expect(verified.properties.find((p) => p.id === 'RS-771').status).toBe('verified');
});

test('duplicate review actions update state', () => {
  const kept = appReducer(initialAppState, { type: A['ADMIN/KEEP_BOTH'], ids: ['RS-901'], actorRole: 'admin' });
  expect(kept.notifications.length).toBeGreaterThan(initialAppState.notifications.length);
});

test('high-risk review can be actioned', () => {
  const next = appReducer(initialAppState, { type: A['ADMIN/RESOLVE_HIGH_RISK'], id: 'RS-771', decision: 'hold', actorRole: 'admin' });
  expect(next).not.toBe(initialAppState);
});

test('admin dashboard renders key queues', () => {
  render(<MemoryRouter><AppProviders><AdminDashboardPage /></AppProviders></MemoryRouter>);
  expect(screen.getByText(/Portfolio overview/i)).toBeInTheDocument();
  expect(screen.getByText(/Flagged duplicates/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /High-risk listings/i })).toBeInTheDocument();
});

function SeedInspectionComplete() {
  const { state, dispatch } = useAppData();
  const target = state.properties.find((p) => p.id === 'RS-771');
  if (target?.status === 'inspection_complete') return <span data-testid="status">{target.status}</span>;
  return <button type="button" onClick={() => dispatch({ type: A['INSPECTION/COMPLETE'], actorRole: 'inspector', id: 'RS-771', items: { premisesMatchPhotos: true, utilitiesConfirmed: true, landlordIdChecked: true, advanceWithinPolicy: true, noDuplicateListing: true }, notes: 'All checks passed on site.' })}>seed-inspected</button>;
}

test('admin can verify from rendered queue', async () => {
  render(<MemoryRouter><AppProviders><SeedInspectionComplete /><AdminDashboardPage /></AppProviders></MemoryRouter>);
  await userEvent.click(screen.getByRole('button', { name: 'seed-inspected' }));
  await userEvent.click(screen.getAllByRole('button', { name: /verify listing/i })[0]);
  expect(screen.queryByText(/RS-771 • 1-Bedroom Self-Contained, Dansoman/i)).not.toBeInTheDocument();
});

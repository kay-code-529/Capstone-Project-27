import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { appReducer, initialAppState } from '../../state/reducer.js';
import A from '../../state/actions.js';
import ListingFormPage from './ListingFormPage.jsx';

function fillRequired(overrides = {}) {
  return {
    title: 'Test Home',
    type: 'Apartment / Flat',
    bedrooms: '2',
    bathrooms: '2',
    area: 'East Legon',
    address: 'Demo address',
    rent: '3200',
    advance: '6',
    idNumber: 'GHA-123456789-0',
    ...overrides,
  };
}

test('24-month advance request is flagged before submission', async () => {
  render(<MemoryRouter><AppProviders><ListingFormPage /></AppProviders></MemoryRouter>);
  await userEvent.type(screen.getByLabelText(/listing title/i), 'Flagged Home');
  await userEvent.type(screen.getByLabelText(/area \/ locality/i), 'East Legon');
  await userEvent.type(screen.getByLabelText(/monthly rent/i), '3200');
  await userEvent.clear(screen.getByLabelText(/advance months requested/i));
  await userEvent.type(screen.getByLabelText(/advance months requested/i), '24');
  expect(screen.getByText(/advance policy flag/i)).toBeInTheDocument();
});

test('submission requires 4 photos and declaration', async () => {
  render(<MemoryRouter><AppProviders><ListingFormPage /></AppProviders></MemoryRouter>);
  await userEvent.click(screen.getByRole('button', { name: /submit for inspection/i }));
  expect(screen.getAllByText(/at least 4 photos required/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/confirm the ownership declaration/i)).toBeInTheDocument();
});

test('landlord cannot verify own listing', () => {
  const inspected = { ...initialAppState, properties: initialAppState.properties.map((p) => p.id === 'RS-2894' ? { ...p, status: 'inspection_complete' } : p) };
  const next = appReducer(inspected, { type: A['ADMIN/VERIFY'], id: 'RS-2894', actorRole: 'landlord' });
  expect(next).toBe(inspected);
});

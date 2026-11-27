import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AppProviders } from '../../tests/AppProviders.jsx';
import HomePage from './HomePage.jsx';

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

test('hero, search and demonstration copy are present', () => {
  renderHome();
  expect(screen.getByText('SAMPLE LISTINGS PLATFORM DEMO')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /find verified rentals you can trust/i })).toBeInTheDocument();
  expect(screen.getByText(/every home physically inspected, landlord identity checked/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/location/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/property type/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/monthly budget/i)).toBeInTheDocument();
  expect(screen.getByText(/100% in-person inspected/i)).toBeInTheDocument();
  expect(screen.getByText('6-month demo policy')).toBeInTheDocument();
  expect(screen.getByText(/direct identity verified landlords/i)).toBeInTheDocument();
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
  expect(screen.getByText(/three layers of protection before you commit a cedi/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /never pay viewing fees to unverified agents/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /featured rentals/i })).toBeInTheDocument();
  expect(screen.getByText('Sample listings')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /view all verified properties/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /how verification works/i })).toBeInTheDocument();
  expect(screen.getAllByRole('heading', { name: /submit|inspect|verify/i }).length).toBeGreaterThanOrEqual(3);
});

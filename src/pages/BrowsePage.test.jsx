import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../tests/AppProviders.jsx';
import BrowsePage from './BrowsePage.jsx';

function renderBrowse(route = '/browse') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders>
        <BrowsePage />
      </AppProviders>
    </MemoryRouter>,
  );
}

function rentValues() {
  return screen.getAllByTestId('card-rent').map((node) => Number(node.textContent.replace(/[^\d]/g, '')));
}

test('shows seeded rentals and filter controls', () => {
  renderBrowse();
  expect(screen.getByRole('heading', { name: /rental listings in greater accra/i })).toBeInTheDocument();
  expect(screen.getByText(/showing \d+ rentals/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/property type/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/area \/ neighborhood/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/sort by/i)).toBeInTheDocument();
});

test('changing a filter updates visible results', async () => {
  renderBrowse();
  expect(rentValues().length).toBeGreaterThan(0);
  await userEvent.selectOptions(screen.getByLabelText(/property type/i), 'Apartment / Flat');
  expect(rentValues().length).toBeGreaterThan(0);
  expect(screen.getAllByText(/apartment \/ flat/i).length).toBeGreaterThan(0);
});

test('home search deep-link initialises the filters', () => {
  renderBrowse('/browse?area=East+Legon&type=Apartment+%2F+Flat&maxPrice=4000');
  expect(screen.getByLabelText(/area \/ neighborhood/i)).toHaveValue('East Legon');
  expect(screen.getByLabelText(/property type/i)).toHaveValue('Apartment / Flat');
  expect(screen.getByLabelText(/maximum price/i)).toHaveValue(4000);
});

test('shows an actionable empty state when nothing matches', async () => {
  renderBrowse('/browse?maxPrice=1');
  expect(screen.getByRole('heading', { name: /no homes match yet/i })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /clear filters and search/i }));
  expect(screen.queryByRole('heading', { name: /no homes match yet/i })).not.toBeInTheDocument();
  expect(rentValues().length).toBeGreaterThan(0);
});

test('sort control changes the card order', async () => {
  renderBrowse();
  await userEvent.selectOptions(screen.getByLabelText(/sort by/i), 'priceAsc');
  const rents = rentValues();
  expect(rents.length).toBeGreaterThan(1);
  expect(rents[0]).toBeLessThanOrEqual(rents[1]);
});

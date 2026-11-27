import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PropertyCard from './PropertyCard.jsx';
import { createInitialState } from '../../data/seed.js';

const clean = createInitialState().properties.find((property) => property.id === 'RS-2894');

function renderCard(props = {}) {
  return render(
    <MemoryRouter>
      <PropertyCard property={clean} onSave={vi.fn()} isSaved={false} {...props} />
    </MemoryRouter>,
  );
}

test('shows rent, trust band, advance term and inspected label', () => {
  renderCard();
  expect(screen.getByText(/GH₵ 3,200/)).toBeInTheDocument();
  expect(screen.getByText(/trust score 100 · low risk/i)).toBeInTheDocument();
  expect(screen.getByText(/6 months advance requested/i)).toBeInTheDocument();
  expect(screen.getByText(/inspected by rentsafe/i)).toBeInTheDocument();
});

test('save action reports the property id and exposes pressed state', () => {
  const onSave = vi.fn();
  renderCard({ onSave, isSaved: true });
  const save = screen.getByRole('button', { name: /unsave modern 2-bedroom apartment/i });
  expect(save).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(save);
  expect(onSave).toHaveBeenCalledWith('RS-2894');
});

test('link points to the seeded property details route', () => {
  renderCard();
  expect(screen.getByRole('link', { name: /modern 2-bedroom apartment/i })).toHaveAttribute('href', '/property/RS-2894');
});

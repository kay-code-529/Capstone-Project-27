import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { PHOTO_CREDITS } from '../../data/photoCredits.js';
import { PhotoCreditsPage } from '../../pages/InfoPages.jsx';
import PropertyGallery from './PropertyGallery.jsx';

const [first, second] = PHOTO_CREDITS;
const PROPERTY = {
  title: 'Sample Flat',
  images: [
    { src: `/assets/photos/${first.file}`, alt: 'Front of the building' },
    { src: `/assets/photos/${second.file}`, alt: 'Living room' },
  ],
  media: [],
};

test('steps through photos and opens them full screen with credits', async () => {
  render(<PropertyGallery property={PROPERTY} />);
  expect(screen.getByRole('img', { name: 'Front of the building' })).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`Photo: ${first.author}`))).toHaveTextContent(/not of this listing/i);

  await userEvent.click(screen.getByRole('button', { name: /next photo/i }));
  expect(await screen.findByRole('img', { name: 'Living room' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /full screen/i }));
  const dialog = await screen.findByRole('dialog', { name: /sample flat: photo 2 of 2/i });
  await userEvent.click(within(dialog).getByRole('button', { name: /^next/i }));
  expect(await within(dialog).findByRole('heading', { name: /photo 1 of 2/i })).toBeInTheDocument();
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.click(within(dialog).getByRole('button', { name: /close/i }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the credits page lists every photo with its author and licence', () => {
  render(<MemoryRouter><PhotoCreditsPage /></MemoryRouter>);
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(PHOTO_CREDITS.length);
  for (const credit of PHOTO_CREDITS) {
    expect(credit.author).toBeTruthy();
    expect(credit.license).toMatch(/CC0|CC BY|Public domain/i);
    expect(credit.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
  }
});

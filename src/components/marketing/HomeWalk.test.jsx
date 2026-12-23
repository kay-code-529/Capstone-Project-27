import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import HomeWalk from './HomeWalk';

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducedMotion: () => true,
}));

describe('HomeWalk with reduced motion', () => {
  it('shows every stop as a still, labelled as a sample, with a link to Browse', () => {
    render(<MemoryRouter><HomeWalk /></MemoryRouter>);

    const section = screen.getByRole('region', { name: /every room, checked before you visit/i });
    const stops = within(section).getAllByRole('listitem');
    expect(stops).toHaveLength(3);
    expect(within(stops[0]).getByRole('heading', { name: /is the landlord who they say they are/i })).toBeInTheDocument();
    expect(within(stops[0]).getByRole('img')).toBeInTheDocument();
    expect(within(section).getByText(/sample listing · illustrative photos/i)).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: /browse verified homes/i })).toHaveAttribute('href', '/browse');
  });
});

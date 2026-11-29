import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import WalkthroughPlayer from './WalkthroughPlayer.jsx';
import PropertyVideoTour from './PropertyVideoTour.jsx';
import AreaMap from './AreaMap.jsx';

describe('media components', () => {
  test('walkthrough has play, pause, replay and captions', async () => {
    render(<WalkthroughPlayer />);
    expect(screen.getByRole('button', { name: /play walkthrough/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /play walkthrough/i }));
    expect(screen.getByRole('heading', { name: /scene 1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pause/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    expect(screen.getByText(/Caption:/i)).toBeInTheDocument();
  });

  test('property video tour renders a placeholder label, not real footage claims', () => {
    render(<PropertyVideoTour property={{ title: 'Demo', videoTour: { label: 'Demonstration footage placeholder' } }} />);
    expect(screen.getByText(/video tour/i)).toBeInTheDocument();
    expect(screen.getByText(/demonstration footage|placeholder/i)).toBeInTheDocument();
  });

  test('area map renders a non-claiming placeholder', () => {
    render(<AreaMap area="East Legon" />);
    expect(screen.getByText(/Sample map placeholder/i)).toBeInTheDocument();
    expect(screen.getByText(/not exact location/i)).toBeInTheDocument();
  });
});

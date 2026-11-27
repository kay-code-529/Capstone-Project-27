import { render, screen } from '@testing-library/react';
import App from './App.jsx';

test('renders RentSafe Ghana brand and navigation landmarks', () => {
  render(<App />);
  expect(screen.getAllByText(/RentSafe Ghana/i).length).toBeGreaterThan(0);
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});

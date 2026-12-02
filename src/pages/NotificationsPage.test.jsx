import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { AppProviders } from '../../tests/AppProviders.jsx';
import NotificationsPage from './NotificationsPage.jsx';

afterEach(() => vi.unstubAllGlobals());

test('lists notifications and marks one as read through the API', async () => {
  const item = { id: 'n-1', title: 'Viewing confirmed', body: 'Your viewing is confirmed.', readAt: null, createdAt: '2026-11-10T10:00:00.000Z' };
  const json = (status, payload) => Promise.resolve({ ok: status < 300, status, json: async () => payload });
  const fetchMock = vi.fn((url, options = {}) => {
    if (url === '/api/auth/me') return json(200, { user: { id: 'u-1', email: 'a@example.com', fullName: 'A', role: 'RENTER' } });
    if (url === '/api/notifications') return json(200, { data: [item] });
    if (url === '/api/notifications/n-1/read' && options.method === 'PATCH') {
      item.readAt = '2026-11-11T10:00:00.000Z';
      return json(200, { notification: item });
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<MemoryRouter><AppProviders><NotificationsPage /></AppProviders></MemoryRouter>);

  expect(await screen.findByText('Viewing confirmed')).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Notifications, 1 unread' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /mark as read/i }));
  expect(await screen.findByRole('link', { name: 'Notifications' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /mark as read/i })).not.toBeInTheDocument();
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthProvider.jsx';
import RoleRoute from '../components/layout/RoleRoute.jsx';

function Probe() {
  const { session, signIn, signOut } = useAuth();
  return (
    <div>
      <span data-testid="role">{session.role}</span>
      <span data-testid="signed-in">{String(session.signedIn)}</span>
      <button onClick={() => signIn({ email: 'a@b.gh', role: 'admin' })}>Sign in</button>
      <button onClick={signOut}>Sign out</button>
    </div>
  );
}

function renderProbe() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </MemoryRouter>,
  );
}

test('sign in sets the demo role and sign out clears the session', async () => {
  renderProbe();
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  expect(screen.getByTestId('role')).toHaveTextContent('admin');
  expect(screen.getByTestId('signed-in')).toHaveTextContent('true');
  await userEvent.click(screen.getByRole('button', { name: /sign out/i }));
  expect(screen.getByTestId('signed-in')).toHaveTextContent('false');
});

test('unauthorised role route redirects away from protected content', () => {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthProvider>
        <RoleRoute allow={['admin']}>
          <div>Admin</div>
        </RoleRoute>
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(screen.queryByText('Admin')).not.toBeInTheDocument();
});

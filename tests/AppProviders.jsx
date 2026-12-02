import { AuthProvider } from '../src/state/AuthProvider.jsx';

export function AppProviders({ children }) {
  return (
    <AuthProvider>{children}</AuthProvider>
  );
}

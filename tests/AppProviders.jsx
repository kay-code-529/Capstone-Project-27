import { AuthProvider } from '../src/state/AuthProvider.jsx';
import { AppDataProvider } from '../src/state/AppDataProvider.jsx';

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <AppDataProvider>{children}</AppDataProvider>
    </AuthProvider>
  );
}

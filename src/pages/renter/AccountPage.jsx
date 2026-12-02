import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';

export default function AccountPage() {
  const { session, signOut, logoutError } = useAuth();

  return (
    <DashboardLayout role="renter" title="Account">
      <div className="card stack">
        {logoutError && <p className="inline-alert" role="alert">{logoutError}</p>}
        <p><strong>Name:</strong> {session.name || 'Demo renter'}</p>
        <p><strong>Email:</strong> {session.email || 'renter@demo.rentsafe.gh'}</p>
        <p><strong>Role:</strong> {session.role}</p>
        <p className="form-note">Demo roles are for test exploration only, not real permissions.</p>
        <Button variant="secondary" onClick={signOut}>Sign out</Button>
      </div>
    </DashboardLayout>
  );
}

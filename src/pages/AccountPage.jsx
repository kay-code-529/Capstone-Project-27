import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import SidePanel from '../components/layout/SidePanel.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../state/AuthProvider.jsx';

export default function AccountPage() {
  const { user, session, signOut, logoutError } = useAuth();
  const rows = [
    ['Name', user?.fullName],
    ['Email', user?.email],
    ['Phone', user?.phone],
    ['Account type', session.role],
  ];

  return (
    <DashboardLayout
      role={session.role}
      title="My account"
      lead="The details RentSafe holds for your sign-in."
      aside={<SidePanel title="Keep your account safe" lines={['Never share your password or a reset link, even with someone who says they work for RentSafe.', 'Sign out on shared devices.']} />}
    >
      <div className="card stack">
        {logoutError && <p className="inline-alert" role="alert">{logoutError}</p>}
        <dl className="definition">
          {rows.filter(([, value]) => value).map(([label, value]) => (
            <div key={label} style={{ display: 'contents' }}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div><Button variant="secondary" onClick={signOut}>Sign out</Button></div>
      </div>
    </DashboardLayout>
  );
}

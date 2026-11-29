import { DEMO_CREDENTIALS } from '../../data/seed.js';
import { useAuth } from '../../state/AuthProvider.jsx';

const ROLES = [
  { key: 'renter', label: 'Renter' },
  { key: 'landlord', label: 'Landlord' },
  { key: 'inspector', label: 'Inspector' },
  { key: 'admin', label: 'Admin' },
];

export default function DemoRoleSwitcher() {
  const { session, setRole } = useAuth();

  return (
    <section className="demo-role-switcher stack" aria-label="Demo role switcher">
      <p className="demo-role-switcher__eyebrow">DEMO ROLES</p>
      <p>Pre-fills demo credentials and permissions for test exploration.</p>
      <div className="demo-role-switcher__buttons" role="group" aria-label="Select a demo role">
        {ROLES.map((role) => {
          const active = session.role === role.key;
          return (
            <button
              key={role.key}
              type="button"
              className={`btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`}
              aria-pressed={active}
              onClick={() => setRole(role.key)}
            >
              {role.label}
            </button>
          );
        })}
      </div>
      <p className="demo-role-switcher__selected">Selected: {DEMO_CREDENTIALS[session.role]?.roleLabel || session.role}</p>
      <p className="form-note">Demo roles are for test exploration only, not real permissions.</p>
    </section>
  );
}

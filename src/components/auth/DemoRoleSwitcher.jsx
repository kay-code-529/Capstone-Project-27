import { DEMO_CREDENTIALS } from '../../data/seed.js';

const ROLES = [
  { key: 'renter', label: 'Renter' },
  { key: 'landlord', label: 'Landlord' },
  { key: 'inspector', label: 'Inspector' },
  { key: 'admin', label: 'Admin' },
];

export default function DemoRoleSwitcher({ role = 'renter', onSelect = () => {} }) {
  return (
    <section className="demo-role-switcher stack" aria-label="Demo role switcher">
      <p className="demo-role-switcher__eyebrow">NON-SECURE DEMO ONLY</p>
      <p>This non-secure demo switcher only prefills the form&apos;s email field. It does not grant access.</p>
      <div className="demo-role-switcher__buttons" role="group" aria-label="Select a demo role">
        {ROLES.map((option) => {
          const active = role === option.key;
          return (
            <button
              key={option.key}
              type="button"
              className={`btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`}
              aria-pressed={active}
              onClick={() => onSelect(option.key)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <p className="demo-role-switcher__selected">Selected: {DEMO_CREDENTIALS[role]?.roleLabel || role}</p>
      <p className="form-note">The server session decides your real role; demo roles never do.</p>
    </section>
  );
}

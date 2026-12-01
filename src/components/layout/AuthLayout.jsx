import { useId } from 'react';

export default function AuthLayout({ eyebrow = 'RentSafe Ghana', title, note, children, className = '' }) {
  const titleId = useId();

  return (
    <main id="main-content" className="auth-layout">
      <div className={`auth-layout__inner ${className}`.trim()}>
        <div className="auth-card stack" aria-labelledby={title ? titleId : undefined}>
          <header className="stack">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h1 id={titleId}>{title}</h1>}
            {note && <p className="auth-card__notice">{note}</p>}
          </header>
          {children}
        </div>
      </div>
    </main>
  );
}

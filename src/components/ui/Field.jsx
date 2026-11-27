export default function Field({ label, htmlFor, hint, error, children, className = '' }) {
  const describedBy = [hint && `${htmlFor}-hint`, error && `${htmlFor}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${className}`.trim()}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      <div className="field__control" aria-describedby={describedBy}>
        {children}
      </div>
      {hint && <p className="field__hint" id={`${htmlFor}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${htmlFor}-error`} role="alert">{error}</p>}
    </div>
  );
}

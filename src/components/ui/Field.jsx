import { cloneElement, isValidElement, useId } from 'react';

export default function Field({ label, htmlFor, hint, error, describedBy, children, className = '' }) {
  const generatedId = useId();
  const controlId = htmlFor || (isValidElement(children) ? children.props.id : undefined) || generatedId;
  const labelId = `${controlId}-label`;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const extraIds = Array.isArray(describedBy) ? describedBy : describedBy ? [describedBy] : [];
  const describedByIds = [hint && hintId, error && errorId, ...extraIds].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id || controlId,
        'aria-labelledby': [children.props['aria-labelledby'], label && labelId].filter(Boolean).join(' ') || undefined,
        'aria-describedby': [children.props['aria-describedby'], describedByIds].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })
    : children;

  return (
    <div className={`field ${className}`.trim()}>
      {label && <label id={labelId} htmlFor={controlId}>{label}</label>}
      <div className="field__control">
        {control}
      </div>
      {hint && <p className="field__hint" id={hintId}>{hint}</p>}
      {error && <p className="field__error" id={errorId} role="alert">{error}</p>}
    </div>
  );
}

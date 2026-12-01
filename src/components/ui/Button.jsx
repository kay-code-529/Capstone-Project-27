export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  type = 'button',
  disabled,
  ref,
  children,
  ...props
}) {
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={`btn btn--${variant} btn--${size} ${className}`.trim()}
      disabled={loading || disabled}
      aria-busy={loading ? 'true' : undefined}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export default function Badge({ tone = 'navy', children, className = '', ...props }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}

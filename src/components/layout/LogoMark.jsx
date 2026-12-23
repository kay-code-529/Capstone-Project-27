/**
 * RentSafe's mark: a shield with a house inside and a tick, for "a home that
 * was checked". `tone="light"` is for dark backgrounds.
 */
export default function LogoMark({ size = 32, tone = 'dark', className = '' }) {
  const shield = tone === 'light' ? '#ffffff' : 'var(--navy, #00152f)';
  const house = tone === 'light' ? 'var(--navy, #00152f)' : '#ffffff';
  const tick = tone === 'light' ? '#3ccf8e' : 'var(--success, #0f7b52)';
  return (
    <svg className={`logo-mark ${className}`.trim()} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path className="logo-mark__shield" pathLength="1" d="M24 4 41 11v12c0 10.5-7.2 18.6-17 21-9.8-2.4-17-10.5-17-21V11z" fill={shield} />
      <path className="logo-mark__house" d="M14 24.5 24 16l10 8.5V34H14z" fill={house} />
      <path className="logo-mark__tick" pathLength="1" d="m19 26.5 3.6 3.6 6.6-6.8" fill="none" stroke={tick} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

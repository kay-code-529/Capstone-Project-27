/** The right-hand help or summary panel used on task pages. */
export default function SidePanel({ title, lines = [], children }) {
  return (
    <section className="side-panel" aria-label={title}>
      <h2>{title}</h2>
      {lines.map((line) => <p key={line}>{line}</p>)}
      {children}
    </section>
  );
}

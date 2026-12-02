const ITEMS = ['100% In-person inspected', '6-month demo policy', 'Direct identity verified landlords'];

export default function TrustStrip() {
  return (
    <ul className="hero__trust-strip">
      {ITEMS.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

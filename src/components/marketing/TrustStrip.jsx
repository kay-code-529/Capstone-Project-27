import { CircleCheck } from 'lucide-react';

const ITEMS = ['100% In-person inspected', '6-month advance policy', 'Landlord identity checked in person'];

export default function TrustStrip() {
  return (
    <ul className="hero__trust-strip">
      {ITEMS.map((item) => <li key={item}><CircleCheck size={15} aria-hidden="true" />{item}</li>)}
    </ul>
  );
}

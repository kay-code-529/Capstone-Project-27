import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Brand({ name = 'RentSafe', onClick }) {
  return (
    <Link className="brand" to="/" onClick={onClick}>
      <ShieldCheck className="brand__mark" size={24} aria-hidden="true" />
      <span>{name}</span>
    </Link>
  );
}

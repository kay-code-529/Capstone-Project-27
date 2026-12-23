import { Link } from 'react-router-dom';
import LogoMark from './LogoMark.jsx';

/** The RentSafe logo: the mark and a two-tone wordmark. `name` is what screen readers hear. */
export default function Brand({ name = 'RentSafe', onClick }) {
  return (
    <Link className="brand" to="/" onClick={onClick}>
      <LogoMark className="brand__mark" size={34} />
      <span className="visually-hidden">{name}</span>
      <span className="brand__word" aria-hidden="true">
        <span className="brand__name">Rent<span className="brand__safe">Safe</span></span>
        <span className="brand__country">Ghana</span>
      </span>
    </Link>
  );
}

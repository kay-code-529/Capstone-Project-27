import { Link } from 'react-router-dom';
import { USES_BROWSER_STORAGE } from '../../local/mode.js';

/** Says plainly where data is kept while the app runs on browser storage. */
export default function StorageNotice() {
  if (!USES_BROWSER_STORAGE) return null;
  return (
    <p className="storage-notice" role="note">
      Saved in this browser only: accounts, listings and photos you add stay on this device and are not shared with
      anyone else. <Link to="/support#browser-storage">What this means</Link>
    </p>
  );
}

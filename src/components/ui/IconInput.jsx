import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** An input with a leading icon; `reveal` adds a show/hide button for passwords. */
export default function IconInput({ icon: Icon, reveal = false, type = 'text', ...props }) {
  const [shown, setShown] = useState(false);
  return (
    <span className={reveal ? 'input-icon input-icon--action' : 'input-icon'}>
      <Icon size={18} aria-hidden="true" />
      <input {...props} type={reveal && shown ? 'text' : type} />
      {reveal && (
        <button type="button" className="input-icon__action" aria-label={shown ? 'Hide characters' : 'Show characters'} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      )}
    </span>
  );
}

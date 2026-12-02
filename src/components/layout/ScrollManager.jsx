import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** New pages open at the top; links with a hash go to that section. */
export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView?.();
    else if (!hash) document.documentElement.scrollTop = 0;
  }, [pathname, hash]);

  return null;
}

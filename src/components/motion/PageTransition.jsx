import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import * as m from 'motion/react-m';
import { useScrollReveal } from './useScrollReveal.js';

/**
 * Fades page content in on navigation. Opacity only: a transform here would
 * reposition fixed bars inside the page. The first load does not fade.
 * Sections and cards further down the page fade up as they scroll into view.
 */
export default function PageTransition({ children }) {
  const { key, pathname, hash } = useLocation();
  const scope = useRef(null);
  useScrollReveal(scope, pathname);

  // Runs once the page itself has loaded, so a link to a section can find it.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.();
    else document.documentElement.scrollTop = 0;
  }, [pathname, hash]);

  return (
    <m.div
      ref={scope}
      key={pathname}
      data-page-transition
      initial={key === 'default' ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </m.div>
  );
}

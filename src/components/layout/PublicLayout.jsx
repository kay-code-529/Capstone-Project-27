import { Suspense } from 'react';
import PageTransition from '../motion/PageTransition.jsx';
import PageLoading from '../ui/PageLoading.jsx';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import BottomNav from './BottomNav.jsx';

export default function PublicLayout({ children }) {
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <SiteHeader />
      <main id="main-content">
        <Suspense fallback={<PageLoading />}>
          <PageTransition>{children}</PageTransition>
        </Suspense>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}

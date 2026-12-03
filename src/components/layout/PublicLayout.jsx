import { Suspense } from 'react';
import BackToTop from '../motion/BackToTop.jsx';
import PageTransition from '../motion/PageTransition.jsx';
import ScrollProgress from '../motion/ScrollProgress.jsx';
import PageLoading from '../ui/PageLoading.jsx';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import BottomNav from './BottomNav.jsx';

export default function PublicLayout({ children }) {
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <SiteHeader />
      <ScrollProgress />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<PageLoading />}>
          <PageTransition>{children}</PageTransition>
        </Suspense>
      </main>
      <SiteFooter />
      <BackToTop />
      <BottomNav />
    </div>
  );
}

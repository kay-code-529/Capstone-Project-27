import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import StorageNotice from './components/layout/StorageNotice.jsx';
import SiteIntro from './components/motion/SiteIntro.jsx';
import { AuthProvider } from './state/AuthProvider.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import AppMotionProvider from './components/motion/AppMotionProvider.jsx';
import PageLoading from './components/ui/PageLoading.jsx';
import HomePage from './pages/HomePage.jsx';
import RoleRoute from './components/layout/RoleRoute.jsx';

const BrowsePage = lazy(() => import('./pages/BrowsePage.jsx'));
const PropertyDetailPage = lazy(() => import('./pages/PropertyDetailPage.jsx'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/auth/SignupPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const HowVerificationWorksPage = lazy(() => import('./pages/InfoPages.jsx').then((module) => ({ default: module.HowVerificationWorksPage })));
const NotFoundPage = lazy(() => import('./pages/InfoPages.jsx').then((module) => ({ default: module.NotFoundPage })));
const SupportPage = lazy(() => import('./pages/InfoPages.jsx').then((module) => ({ default: module.SupportPage })));
const PhotoCreditsPage = lazy(() => import('./pages/InfoPages.jsx').then((module) => ({ default: module.PhotoCreditsPage })));
const TermsPage = lazy(() => import('./pages/InfoPages.jsx').then((module) => ({ default: module.TermsPage })));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx'));
const RenterDashboardPage = lazy(() => import('./pages/renter/RenterDashboardPage.jsx'));
const RequestsPage = lazy(() => import('./pages/renter/RequestsPage.jsx'));
const ReportPage = lazy(() => import('./pages/renter/ReportPage.jsx'));
const LandlordCasesPage = lazy(() => import('./pages/renter/ReportPage.jsx').then((m) => ({ default: m.LandlordCasesPage })));
const HandoverPage = lazy(() => import('./pages/renter/HandoverPage.jsx'));
const LandlordDashboardPage = lazy(() => import('./pages/landlord/LandlordDashboardPage.jsx'));
const ListingFormPage = lazy(() => import('./pages/landlord/ListingFormPage.jsx'));
const ListingStatusPage = lazy(() => import('./pages/landlord/ListingStatusPage.jsx'));
const InspectorDashboardPage = lazy(() => import('./pages/inspector/InspectorDashboardPage.jsx'));
const InspectionPage = lazy(() => import('./pages/inspector/InspectionPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));

const ANY_ROLE = ['renter', 'landlord', 'inspector', 'admin'];

const PUBLIC_ROUTES = [
  ['/', HomePage],
  ['/browse', BrowsePage],
  ['/property/:id', PropertyDetailPage],
  ['/how-verification-works', HowVerificationWorksPage],
  ['/support', SupportPage],
  ['/terms', TermsPage],
  ['/photo-credits', PhotoCreditsPage],
  ['/about', AboutPage],
  ['/login', LoginPage],
  ['/signup', SignupPage],
  ['/forgot-password', ForgotPasswordPage],
  ['/reset-password', ResetPasswordPage],
  ['*', NotFoundPage],
];

const ROLE_ROUTES = [
  ['/account', ANY_ROLE, AccountPage],
  ['/notifications', ANY_ROLE, NotificationsPage],
  ['/renter', ['renter'], RenterDashboardPage],
  ['/renter/requests', ['renter'], RequestsPage],
  ['/renter/reports', ['renter'], ReportPage],
  ['/renter/handover', ['renter'], HandoverPage],
  ['/landlord', ['landlord'], LandlordDashboardPage],
  ['/landlord/submit', ['landlord'], ListingFormPage],
  ['/landlord/listings/:id', ['landlord'], ListingStatusPage],
  ['/landlord/cases', ['landlord'], LandlordCasesPage],
  ['/inspector', ['inspector'], InspectorDashboardPage],
  ['/inspector/:id', ['inspector'], InspectionPage],
  ['/admin', ['admin'], AdminDashboardPage],
];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppMotionProvider>
          <SiteIntro />
          <StorageNotice />
          <Routes>
            <Route element={<PublicLayout><Outlet /></PublicLayout>}>
              {PUBLIC_ROUTES.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
            </Route>
            {ROLE_ROUTES.map(([path, allow, Page]) => (
              <Route
                key={path}
                path={path}
                element={<RoleRoute allow={allow}><Suspense fallback={<PageLoading />}><Page /></Suspense></RoleRoute>}
              />
            ))}
            <Route path="/renter/account" element={<Navigate to="/account" replace />} />
          </Routes>
        </AppMotionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

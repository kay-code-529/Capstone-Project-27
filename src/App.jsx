import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './state/AuthProvider.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import ScrollManager from './components/layout/ScrollManager.jsx';
import HomePage from './pages/HomePage.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import PropertyDetailPage from './pages/PropertyDetailPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import SignupPage from './pages/auth/SignupPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import { HowVerificationWorksPage, NotFoundPage, SupportPage, TermsPage } from './pages/InfoPages.jsx';
import RoleRoute from './components/layout/RoleRoute.jsx';
import AccountPage from './pages/AccountPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import RenterDashboardPage from './pages/renter/RenterDashboardPage.jsx';
import RequestsPage from './pages/renter/RequestsPage.jsx';
import ReportPage from './pages/renter/ReportPage.jsx';
import HandoverPage from './pages/renter/HandoverPage.jsx';
import LandlordDashboardPage from './pages/landlord/LandlordDashboardPage.jsx';
import ListingFormPage from './pages/landlord/ListingFormPage.jsx';
import ListingStatusPage from './pages/landlord/ListingStatusPage.jsx';
import InspectorDashboardPage from './pages/inspector/InspectorDashboardPage.jsx';
import InspectionPage from './pages/inspector/InspectionPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';

const ANY_ROLE = ['renter', 'landlord', 'inspector', 'admin'];

const PUBLIC_ROUTES = [
  ['/', HomePage],
  ['/browse', BrowsePage],
  ['/property/:id', PropertyDetailPage],
  ['/how-verification-works', HowVerificationWorksPage],
  ['/support', SupportPage],
  ['/terms', TermsPage],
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
  ['/inspector', ['inspector'], InspectorDashboardPage],
  ['/inspector/:id', ['inspector'], InspectionPage],
  ['/admin', ['admin'], AdminDashboardPage],
];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollManager />
        <Routes>
          {PUBLIC_ROUTES.map(([path, Page]) => (
            <Route key={path} path={path} element={<PublicLayout><Page /></PublicLayout>} />
          ))}
          {ROLE_ROUTES.map(([path, allow, Page]) => (
            <Route key={path} path={path} element={<RoleRoute allow={allow}><Page /></RoleRoute>} />
          ))}
          <Route path="/renter/account" element={<Navigate to="/account" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

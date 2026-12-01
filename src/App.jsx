import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './state/AuthProvider.jsx';
import { AppDataProvider } from './state/AppDataProvider.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import PropertyDetailPage from './pages/PropertyDetailPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import SignupPage from './pages/auth/SignupPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import RoleRoute from './components/layout/RoleRoute.jsx';
import RenterDashboardPage from './pages/renter/RenterDashboardPage.jsx';
import RequestsPage from './pages/renter/RequestsPage.jsx';
import ReportPage from './pages/renter/ReportPage.jsx';
import HandoverPage from './pages/renter/HandoverPage.jsx';
import AccountPage from './pages/renter/AccountPage.jsx';
import LandlordDashboardPage from './pages/landlord/LandlordDashboardPage.jsx';
import ListingFormPage from './pages/landlord/ListingFormPage.jsx';
import ListingStatusPage from './pages/landlord/ListingStatusPage.jsx';
import InspectorDashboardPage from './pages/inspector/InspectorDashboardPage.jsx';
import InspectionPage from './pages/inspector/InspectionPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';

function Placeholder({ title }) {
  return (
    <div className="container section stack">
      <h1>{title}</h1>
      <p>This page is part of the RentSafe Ghana demonstration application.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppDataProvider>
          <Routes>
            <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
            <Route path="/browse" element={<PublicLayout><BrowsePage /></PublicLayout>} />
            <Route path="/property/:id" element={<PublicLayout><PropertyDetailPage /></PublicLayout>} />
            <Route path="/how-verification-works" element={<PublicLayout><Placeholder title="How verification works" /><div className="container section"><p>This prototype demonstrates a three-step flow: submit, inspect, and verify. See the home page for the full explainer.</p></div></PublicLayout>} />
            <Route path="/support" element={<PublicLayout><Placeholder title="Help desk" /><div className="container section"><p>Demo support page. For real emergencies, contact local emergency services.</p></div></PublicLayout>} />
            <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
            <Route path="/signup" element={<PublicLayout><SignupPage /></PublicLayout>} />
            <Route path="/forgot-password" element={<PublicLayout><ForgotPasswordPage /></PublicLayout>} />
            <Route path="/reset-password" element={<PublicLayout><ResetPasswordPage /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
            <Route path="/renter" element={<RoleRoute allow={['renter']}><RenterDashboardPage /></RoleRoute>} />
            <Route path="/renter/requests" element={<RoleRoute allow={['renter']}><RequestsPage /></RoleRoute>} />
            <Route path="/renter/reports" element={<RoleRoute allow={['renter']}><ReportPage /></RoleRoute>} />
            <Route path="/renter/handover" element={<RoleRoute allow={['renter']}><HandoverPage /></RoleRoute>} />
            <Route path="/renter/account" element={<RoleRoute allow={['renter']}><AccountPage /></RoleRoute>} />
            <Route path="/landlord" element={<RoleRoute allow={['landlord']}><LandlordDashboardPage /></RoleRoute>} />
            <Route path="/landlord/submit" element={<RoleRoute allow={['landlord']}><ListingFormPage /></RoleRoute>} />
            <Route path="/landlord/listings/:id" element={<RoleRoute allow={['landlord']}><ListingStatusPage /></RoleRoute>} />
            <Route path="/inspector" element={<RoleRoute allow={['inspector']}><InspectorDashboardPage /></RoleRoute>} />
            <Route path="/inspector/:id" element={<RoleRoute allow={['inspector']}><InspectionPage /></RoleRoute>} />
            <Route path="/admin" element={<RoleRoute allow={['admin']}><AdminDashboardPage /></RoleRoute>} />
            <Route path="*" element={<PublicLayout><Placeholder title="Page not found" /></PublicLayout>} />
          </Routes>
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './state/AuthProvider.jsx';
import { AppDataProvider } from './state/AppDataProvider.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import PropertyDetailPage from './pages/PropertyDetailPage.jsx';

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
            <Route path="/how-verification-works" element={<PublicLayout><Placeholder title="How Verification Works" /></PublicLayout>} />
            <Route path="/support" element={<PublicLayout><Placeholder title="Help desk" /></PublicLayout>} />
            <Route path="/login" element={<PublicLayout><Placeholder title="Log in" /></PublicLayout>} />
            <Route path="*" element={<PublicLayout><Placeholder title="Page not found" /></PublicLayout>} />
          </Routes>
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

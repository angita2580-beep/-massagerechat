/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AgeGateModal } from './components/AgeGateModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AppProvider } from './context/AppContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AddProfilePage } from './pages/AddProfilePage';
import { AgenciesPage, AgencyDetailPage } from './pages/AgenciesPage';
import { AuthAccountPage } from './pages/AuthAccountPage';
import { ContactPage } from './pages/ContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { HomePage } from './pages/HomePage';
import { LocationDirectoryPage } from './pages/LocationDirectoryPage';
import { ProfileDetailPage } from './pages/ProfileDetailPage';
import { LegalPage, SafetyPage } from './pages/SafetyLegalPage';
import { SearchPage } from './pages/SearchPage';
import { UpgradePage } from './pages/UpgradePage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const scrollToTarget = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };
      if (!scrollToTarget()) {
        const timer = setTimeout(scrollToTarget, 80);
        return () => clearTimeout(timer);
      }
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AgeGateModal />
          <div className="min-h-screen flex flex-col bg-[#141414] text-[#F5F5F4]">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/destinations" element={<DestinationsPage />} />
                <Route path="/country/:countrySlug" element={<LocationDirectoryPage />} />
                <Route path="/country/:countrySlug/:citySlug" element={<LocationDirectoryPage />} />
                <Route path="/agencies" element={<AgenciesPage />} />
                <Route path="/agency/:slug" element={<AgencyDetailPage />} />
                <Route path="/profile/:slug" element={<ProfileDetailPage />} />
                <Route path="/auth" element={<AuthAccountPage />} />
                <Route path="/add-profile" element={<AddProfilePage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/upgrade" element={<UpgradePage />} />
                <Route path="/upgrade/:profileId" element={<UpgradePage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/safety" element={<SafetyPage />} />
                <Route path="/legal" element={<LegalPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}

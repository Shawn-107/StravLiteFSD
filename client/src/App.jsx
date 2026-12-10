import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import Navbar from './components/layout/Navbar.jsx';
import MobileNavigation from './components/layout/MobileNavigation.jsx';
import Footer from './components/layout/Footer.jsx';
import Home from './pages/Home.jsx';
import RouteDetails from './pages/RouteDetails.jsx';
import ReportDanger from './pages/ReportDanger.jsx';
import CompareRoutes from './pages/CompareRoutes.jsx';
import Profile from './pages/Profile.jsx';
import SafetyMode from './pages/SafetyMode.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const { pathname, search } = useLocation();

  // A new page starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="btn-primary sr-only z-30 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/routes/:id" element={<RouteDetails />} />
          {/* The key gives a fresh form when switching between new and edit. */}
          <Route path="/report" element={<ReportDanger key={search} />} />
          <Route path="/compare" element={<CompareRoutes />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/activity" element={<SafetyMode />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <MobileNavigation />
    </div>
  );
}

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import { RoleProvider, useRole } from './context/RoleContext';
import { landingFor } from './config/roles';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import DashboardPage from './pages/DashboardPage';
import DemandForecasting from './pages/DemandForecasting';
import InventoryPage from './pages/InventoryPage';
import IncomingRequestsPage from './pages/IncomingRequestsPage';
import StockMovementsPage from './pages/StockMovementsPage';
import ImportCenter from './pages/ImportCenter';
import AnalyticsPage from './pages/AnalyticsPage';
import WhatIfSimulator from './pages/WhatIfSimulator';
import SupplierSelection from './pages/SupplierSelection';
import HelpSupportPage from './pages/HelpSupportPage';
import Placeholder from './pages/Placeholder';

import { NAV_GROUPS } from './config/navigation';
import { ForecastProvider } from './context/ForecastContext';

// Exclude pages that already have dedicated routes.
const otherPages = NAV_GROUPS.flatMap((group) => group.items).filter(
  (item) =>
    item.path !== '/dashboard' &&
    item.path !== '/forecasting' &&
    item.path !== '/inventory' &&
    item.path !== '/requests' &&
    item.path !== '/import' &&
    item.path !== '/stock-movements' &&
    item.path !== '/analytics' &&
    item.path !== '/what-if' &&
    item.path !== '/suppliers' &&
    item.path !== '/supplier-portal' &&
    item.path !== '/help'
);

function HomeRedirect() {
  const { currentRole } = useRole();

  if (!currentRole) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={landingFor(currentRole)} replace />;
}

export default function App() {
  return (
    <RoleProvider>
      <ForecastProvider>
        <Router>
          <Routes>
            {/* Authentication routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected application routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<HomeRedirect />} />

                <Route element={<RoleGuard />}>
                  {/* Dashboard */}
                  <Route
                    path="/dashboard"
                    element={<DashboardPage />}
                  />

                  {/* Demand Forecasting */}
                  <Route
                    path="/forecasting"
                    element={<DemandForecasting />}
                  />

                  {/* Inventory Management */}
                  <Route
                    path="/inventory"
                    element={<InventoryPage />}
                  />

                  {/* Incoming Requests */}
                  <Route
                    path="/requests"
                    element={<IncomingRequestsPage />}
                  />

                  {/* Stock Movements */}
                  <Route
                    path="/stock-movements"
                    element={<StockMovementsPage />}
                  />

                  {/* Import Center */}
                  <Route
                    path="/import"
                    element={<ImportCenter />}
                  />

                  {/* Analytics */}
                  <Route
                    path="/analytics"
                    element={<AnalyticsPage />}
                  />

                  {/* What-If Simulator */}
                  <Route
                    path="/what-if"
                    element={<WhatIfSimulator />}
                  />

                  {/* Supplier Selection and Procurement */}
                  <Route
                    path="/suppliers"
                    element={<SupplierSelection />}
                  />

                  {/* Supplier Portal */}
                  <Route
                    path="/supplier-portal"
                    element={<SupplierSelection />}
                  />

                  {/* Help & Support */}
                  <Route
                    path="/help"
                    element={<HelpSupportPage />}
                  />

                  {/* Other navigation pages */}
                  {otherPages.map((page) => (
                    <Route
                      key={page.path}
                      path={page.path}
                      element={<Placeholder title={page.title} />}
                    />
                  ))}
                </Route>
              </Route>
            </Route>
          </Routes>
        </Router>
      </ForecastProvider>
    </RoleProvider>
  );
}
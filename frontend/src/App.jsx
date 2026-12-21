import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import { RoleProvider } from './context/RoleContext';
import { useAuth } from './context/AuthContext';
import { landingFor } from './config/roles';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';

import Login from './pages/auth/Login';
import DemandForecasting from './pages/DemandForecasting';
import InventoryPage from './pages/InventoryPage';
import IncomingRequestsPage from './pages/IncomingRequestsPage';
import StockMovementsPage from './pages/StockMovementsPage';
import ImportCenter from './pages/ImportCenter';
import AnalyticsPage from './pages/AnalyticsPage';
import WhatIfSimulator from './pages/WhatIfSimulator';
import SupplierSelection from './pages/SupplierSelection';
import Placeholder from './pages/Placeholder';

import { NAV_GROUPS } from './config/navigation';
import { ForecastProvider } from './context/ForecastContext';

// Exclude pages that already have dedicated routes.
// This prevents duplicate routes and unwanted placeholders.
const otherPages = NAV_GROUPS.flatMap((group) => group.items).filter(
  (item) =>
    item.path !== '/forecasting' &&
    item.path !== '/inventory' &&
    item.path !== '/requests' &&
    item.path !== '/import' &&
    item.path !== '/stock-movements' &&
    item.path !== '/analytics' &&
    item.path !== '/what-if' &&
    item.path !== '/suppliers' &&
    item.path !== '/supplier-portal'
);

function HomeRedirect() {
  const { currentUser } = useAuth();

  return <Navigate to={landingFor(currentUser.role)} replace />;
}

export default function App() {
  return (
    <RoleProvider>
      <ForecastProvider>
        <Router>
          <Routes>
            {/* Login */}
            <Route path="/login" element={<Login />} />

            {/* Protected application routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<HomeRedirect />} />

                <Route element={<RoleGuard />}>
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
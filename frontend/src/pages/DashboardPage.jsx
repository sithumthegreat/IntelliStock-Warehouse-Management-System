import React, { useEffect, useMemo, useState } from 'react';
import keycloak from '../auth/keycloak';
import {
  fetchAnalyticsOverview,
  fetchProducts,
  fetchPurchaseOrders,
  fetchStockRequests,
} from '../api/DashboardApi';
import ExecutiveDashboard from '../components/dashboard/ExecutiveDashboard';
import StaffDashboard from '../components/dashboard/StaffDashboard';
import SupplierDashboard from '../components/dashboard/SupplierDashboard';
import RequesterDashboard from '../components/dashboard/RequesterDashboard';

/*
DASHBOARD PAGE
Owner: Dahami Dias (Index: 245022A)
Purpose: Role-aware landing dashboard for all 5 IntelliStock roles.
Detects the active Keycloak role, fetches only permitted API endpoints,
and renders the matching view inside src/components/dashboard/.
*/

function detectDashboardRole() {
  const realmRoles = keycloak?.tokenParsed?.realm_access?.roles || [];
  const clientRoles = Object.values(keycloak?.tokenParsed?.resource_access || {}).flatMap(
    (client) => client?.roles || []
  );

  const normalized = new Set(
    [...realmRoles, ...clientRoles].map((r) =>
      String(r)
        .toUpperCase()
        .replace(/^ROLE_/, '')
        .replace(/[\s-]+/g, '_')
    )
  );

  if (normalized.has('ADMINISTRATOR') || normalized.has('ADMIN')) return 'ADMIN';
  if (normalized.has('WAREHOUSE_MANAGER')) return 'WAREHOUSE_MANAGER';
  if (normalized.has('WAREHOUSE_STAFF')) return 'WAREHOUSE_STAFF';
  if (normalized.has('SUPPLIER')) return 'SUPPLIER';
  if (normalized.has('REQUESTING_ENTITY') || normalized.has('REQUEST_ENTITY')) {
    return 'REQUEST_ENTITY';
  }

  return 'REQUEST_ENTITY';
}

function formatPoStatus(status, deliveryStatus) {
  if (deliveryStatus && deliveryStatus !== 'PENDING') return deliveryStatus.replaceAll('_', ' ');
  return (status || 'OPEN').replaceAll('_', ' ');
}

export default function DashboardPage() {
  const role = useMemo(() => detectDashboardRole(), []);
  const isExecutive = role === 'ADMIN' || role === 'WAREHOUSE_MANAGER';
  const isStaff = role === 'WAREHOUSE_STAFF';
  const isSupplier = role === 'SUPPLIER';
  const isRequester = role === 'REQUEST_ENTITY';

  const canSeeFinancials = isExecutive; //which data is visible
  const canSeeInventoryHealth = isExecutive || isStaff;
  const canSeePOs = isExecutive || isStaff || isSupplier;
  const canSeeRequests = isExecutive || isStaff || isRequester;

  const [isLoading, setIsLoading] = useState(true); //state managemnet
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [allPOs, setAllPOs] = useState([]);
  const [allRequests, setAllRequests] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() { 
      setIsLoading(true);

      const [analyticsRes, posRes, reqsRes, productsRes] = await Promise.allSettled([
        canSeeFinancials ? fetchAnalyticsOverview() : Promise.resolve(null),
        canSeePOs ? fetchPurchaseOrders() : Promise.resolve([]),
        canSeeRequests ? fetchStockRequests() : Promise.resolve([]),
        canSeeInventoryHealth ? fetchProducts() : Promise.resolve([]),
      ]);

      if (!active) return;

      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setAnalytics(analyticsRes.value);
      }

      if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
        setProducts(productsRes.value);
      }

      if (posRes.status === 'fulfilled' && Array.isArray(posRes.value)) {
        const mappedPOs = posRes.value.map((po) => ({ //po are converted into consistent fn shapes
          id: po.poId,
          supplier: po.supplier?.supplierName || po.supplier?.name || 'Supplier',
          value: Number(po.totalAmount) || 0,
          rawStatus: String(po.status || '').toUpperCase(),
          deliveryStatus: String(po.deliveryStatus || '').toUpperCase(),
          status: formatPoStatus(po.status, po.deliveryStatus),
        }));
        setAllPOs(mappedPOs);
      }

      if (reqsRes.status === 'fulfilled' && Array.isArray(reqsRes.value)) {
        const mappedReqs = reqsRes.value.map((r) => { //sq are tranforamed here
          const firstItem = r.items?.[0];
          const itemCount = r.items?.length || 0;
          const summary = firstItem
            ? `${firstItem.productName || firstItem.productId || 'Item'}${
                itemCount > 1 ? ` +${itemCount - 1} more` : ''
              } · ${firstItem.requestedQuantity ?? firstItem.quantity ?? ''} units`
            : `${r.requesterName || 'Retail request'} (${r.requestId})`;
          return {
            id: r.requestId,
            requesterName: r.requesterName,
            summary,
            rawStatus: String(r.status || '').toUpperCase(),
            status: r.status || 'PENDING',
          };
        });
        setAllRequests(mappedReqs);
      }

      setIsLoading(false);
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [canSeeFinancials, canSeeInventoryHealth, canSeePOs, canSeeRequests]);

  const openPOs = useMemo( 
    () =>
      allPOs.filter(
        (po) =>
          po.rawStatus !== 'CLOSED' &&
          po.rawStatus !== 'REJECTED' &&
          po.rawStatus !== 'CANCELLED'
      ),
    [allPOs]
  );

  const inTransitPOs = useMemo( //filtered collection are passed to the role specific component
    () => openPOs.filter((po) => po.deliveryStatus === 'IN_TRANSIT'),
    [openPOs]
  );

  const completedPOs = useMemo(
    () => allPOs.filter((po) => po.rawStatus === 'CLOSED' || po.deliveryStatus === 'DELIVERED'),
    [allPOs]
  );

  const pendingRequests = useMemo(
    () => allRequests.filter((r) => r.rawStatus === 'PENDING'),
    [allRequests]
  );

  const approvedRequests = useMemo(
    () => allRequests.filter((r) => r.rawStatus === 'APPROVED'),
    [allRequests]
  );

  const dispatchedRequests = useMemo(
    () => allRequests.filter((r) => r.rawStatus === 'DISPATCHED' || r.rawStatus === 'COMPLETED'),
    [allRequests]
  );

  const stats = useMemo(() => { //inventory metrics cal
    const lowStockCount = Number(analytics?.lowStockCount) || 0;
    const outOfStockCount = Number(analytics?.outOfStockCount) || 0;
    const LOW_STOCK_THRESHOLD = 50;

    const rawAttention = //analytics fallback behavior
      Array.isArray(analytics?.attentionItems) && analytics.attentionItems.length > 0
        ? analytics.attentionItems.map((item) => ({
            sku: item.productId || item.sku,
            product: item.productName || item.name,
            category: item.category,
            available: item.availableStock,
            safetyStock: item.safetyStock ?? LOW_STOCK_THRESHOLD,
            status: item.status,
          }))
        : products
            .filter((p) => Number(p.availableStock ?? p.currentStock ?? 0) <= LOW_STOCK_THRESHOLD)
            .map((p) => {
              const avail = Number(p.availableStock ?? p.currentStock ?? 0);
              const isOut = avail <= 0;
              return {
                sku: p.sku || p.inventoryId,
                product: p.name || 'Product',
                category: p.category || '—',
                available: avail,
                safetyStock: LOW_STOCK_THRESHOLD,
                status: isOut ? 'Out of stock' : 'Low stock',
              };
            });

    const distinctProductCount = new Set(
      products
        .map((p) => p.productId || p.sku || p.inventoryId)
        .filter(Boolean)
    ).size;

    const totalSkus = Math.max(
      Number(analytics?.totalProductCount) || 0,
      distinctProductCount,
      lowStockCount + outOfStockCount
    );
    const derivedLow = lowStockCount || rawAttention.filter((i) => i.status === 'Low stock').length;
    const derivedOut =
      outOfStockCount || rawAttention.filter((i) => i.status === 'Out of stock').length;
    const healthyCount = Math.max(0, totalSkus - derivedLow - derivedOut);

    return { //returenf objects
      primaryKpiLabel: 'Inventory carrying cost',
      primaryKpiValue: `LKR ${Math.round(Number(analytics?.carryingCost) || 0).toLocaleString()}`,
      primaryKpiSub: `Turnover: ${Number(analytics?.turnover || 0).toFixed(2)}× · Accuracy: ${Number(
        analytics?.forecastAccuracy || 0
      ).toFixed(1)}%`,
      totalSkus,
      healthyCount,
      lowStockCount: derivedLow,
      outOfStockCount: derivedOut,
      totalNeedsReview: Math.max(rawAttention.length, derivedLow + derivedOut),
      needsReview: rawAttention,
    };
  }, [analytics, products]);

  if (isExecutive) { //act as role specific rendering 
    return (
      <ExecutiveDashboard
        isLoading={isLoading}
        analytics={analytics}
        stats={stats}
        openPOs={openPOs}
        pendingRequests={pendingRequests}
        isAdmin={role === 'ADMIN'}
      />
    );
  }

  if (isStaff) {
    return (
      <StaffDashboard
        stats={stats}
        openPOs={openPOs}
        pendingRequests={pendingRequests}
      />
    );
  }

  if (isSupplier) {
    return (
      <SupplierDashboard
        openPOs={openPOs}
        inTransitPOs={inTransitPOs}
        completedPOs={completedPOs}
      />
    );
  }

  return (
    <RequesterDashboard
      pendingRequests={pendingRequests}
      approvedRequests={approvedRequests}
      dispatchedRequests={dispatchedRequests}
    />
  );
}
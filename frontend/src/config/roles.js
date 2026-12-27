export const ROLE_INFO = {
  Administrator: {
    icon: '\u265B',
    text: 'Users, roles and system settings',
  },
  'Warehouse Manager': {
    icon: '\u25A6',
    text: 'Forecasts, approvals and procurement',
  },
  'Warehouse Staff': {
    icon: '\u25A4',
    text: 'Stock levels and goods receiving',
  },
  'Requesting Entity': {
    icon: '\u2637',
    text: 'Submit and track stock requests',
  },
  Supplier: {
    icon: '\u21C4',
    text: 'Respond to purchase orders',
  },
};

export const ROLES = Object.keys(ROLE_INFO);

// Page-level permissions
export const ROLE_PAGES = {
  Administrator: [
    '/dashboard',
    '/analytics',
    '/supplier-reliability',
    '/reports',
    '/what-if',
    '/administration',
    '/notifications',
    '/profile',
    '/help',
  ],

  'Warehouse Manager': [
    '/dashboard',
    '/forecasting',
    '/import',
    '/inventory',
    '/requests',
    '/suppliers',
    '/goods-received',
    '/stock-movements',
    '/analytics',
    '/supplier-reliability',
    '/reports',
    '/what-if',
    '/notifications',
    '/profile',
    '/help',
  ],

  'Warehouse Staff': [
    '/dashboard',
    '/inventory',
    '/goods-received',
    '/stock-movements',
    '/notifications',
    '/profile',
    '/help',
  ],

  'Requesting Entity': [
    '/dashboard',
    '/requests',
    '/notifications',
    '/profile',
    '/help',
  ],

  Supplier: [
    '/dashboard',
    '/supplier-portal',
    '/notifications',
    '/profile',
    '/help',
  ],
};

export const canAccess = (role, pathname) => {
  return (ROLE_PAGES[role] ?? []).some(
    (path) =>
      pathname === path ||
      pathname.startsWith(`${path}/`)
  );
};

export const canAccessAnyRole = (roles, pathname) => {
  return (
    Array.isArray(roles) &&
    roles.some((role) => canAccess(role, pathname))
  );
};

export const landingFor = (role) =>
  ROLE_PAGES[role]?.[0] ?? '/login';

// Action-level permissions
export const ACTION_ROLES = {
  approveForecasts: ['Warehouse Manager'],
  importSalesData: ['Warehouse Manager'],
  manageUsers: ['Administrator'],
  manageProcurement: ['Warehouse Manager'],
  viewStockLevels: [
    'Warehouse Manager',
    'Warehouse Staff',
  ],
  viewAnalytics: [
    'Administrator',
    'Warehouse Manager',
  ],
};

export const canPerformAction = (role, action) => {
  return (ACTION_ROLES[action] ?? []).includes(role);
};

export const canPerformActionWithAnyRole = (
  roles,
  action
) => {
  return (
    Array.isArray(roles) &&
    roles.some((role) =>
      canPerformAction(role, action)
    )
  );
};

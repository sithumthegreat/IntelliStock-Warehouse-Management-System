
const API_BASE_URL = "http://localhost:8080/api/purchase-orders";

const handleResponse = async (response) => {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`
    );
  }

  return data;
};

// Get all purchase orders
export const getPurchaseOrders = async () => {
  const response = await fetch(API_BASE_URL);
  return handleResponse(response);
};

// Get a purchase order by ID
export const getPurchaseOrder = async (poId) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}`
  );
  return handleResponse(response);
};

// Get purchase order items
export const getPurchaseOrderItems = async (poId) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}/items`
  );
  return handleResponse(response);
};

// Get purchase orders by supplier
export const getPurchaseOrdersBySupplier = async (supplierId) => {
  const response = await fetch(
    `${API_BASE_URL}/supplier/${encodeURIComponent(supplierId)}`
  );
  return handleResponse(response);
};

// Create a normal purchase order
export const createPurchaseOrder = async (purchaseOrderData) => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(purchaseOrderData),
  });

  return handleResponse(response);
};

// Create a replacement purchase order
export const createReplacementPurchaseOrder = async (
  originalPoId,
  purchaseOrderData
) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(originalPoId)}/replacement`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(purchaseOrderData),
    }
  );

  return handleResponse(response);
};

// Accept a purchase order
export const acceptPurchaseOrder = async (poId) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}/accept`,
    {
      method: "PUT",
    }
  );

  return handleResponse(response);
};

// Reject a purchase order
export const rejectPurchaseOrder = async (poId, reason) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}/reject`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason }),
    }
  );

  return handleResponse(response);
};

// Update delivery tracking status
export const updatePurchaseOrderTracking = async (
  poId,
  trackingStatus
) => {
  const statusMap = {
    Accepted: "ACCEPTED",
    "In transit": "IN_TRANSIT",
    Delivered: "DELIVERED",
  };

  const deliveryStatus = statusMap[trackingStatus];

  if (!deliveryStatus) {
    throw new Error("Invalid delivery status.");
  }

  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}/tracking`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ deliveryStatus }),
    }
  );

  return handleResponse(response);
};

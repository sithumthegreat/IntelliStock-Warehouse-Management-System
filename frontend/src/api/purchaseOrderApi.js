
const API_BASE_URL = "http://localhost:8080/api/purchase-orders";

// Get all purchase orders
export const getPurchaseOrders = async () => {
  const response = await fetch(API_BASE_URL);

  if (!response.ok) {
    throw new Error("Failed to retrieve purchase orders.");
  }

  return response.json();
};

// Get individual purchase order details
export const getPurchaseOrder = async (poId) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}`
  );

  if (!response.ok) {
    throw new Error("Failed to retrieve purchase order details.");
  }

  return response.json();
};

// Get items belonging to a purchase order
export const getPurchaseOrderItems = async (poId) => {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(poId)}/items`
  );

  if (!response.ok) {
    throw new Error("Failed to retrieve purchase order items.");
  }

  return response.json();
};

// Create a purchase order
export const createPurchaseOrder = async (orderData) => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create purchase order."
    );
  }

  return data;
};

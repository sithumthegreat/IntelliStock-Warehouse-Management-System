const API_BASE_URL = "http://localhost:8080/api";

export const getSuppliers = async () => {
  const response = await fetch(`${API_BASE_URL}/suppliers`);

  if (!response.ok) {
    throw new Error("Failed to fetch suppliers");
  }

  return await response.json();
};

export const getActiveSuppliers = async () => {
  const response = await fetch(`${API_BASE_URL}/suppliers/active`);

  if (!response.ok) {
    throw new Error("Failed to fetch active suppliers");
  }

  return await response.json();
};

export const getSupplierById = async (supplierId) => {
  const response = await fetch(
    `${API_BASE_URL}/suppliers/${encodeURIComponent(supplierId)}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch supplier");
  }

  return await response.json();
};

// Fetch supplier comparison data from Neon
export const getSupplierComparison = async () => {
  const response = await fetch(
    `${API_BASE_URL}/supplier-comparison`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch supplier comparison data");
  }

  return await response.json();
};
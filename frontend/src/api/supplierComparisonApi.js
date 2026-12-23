
const API_BASE_URL = "http://localhost:8080/api/supplier-comparison";

export const getSupplierComparisons = async () => {
    const response = await fetch(API_BASE_URL);

    if (!response.ok) {
        throw new Error("Failed to fetch supplier comparisons");
    }

    return await response.json();
};

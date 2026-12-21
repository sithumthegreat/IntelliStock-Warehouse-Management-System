const API_BASE_URL = 'http://localhost:8080/api/scenarios';

/**
 * Fetches all products from Neon DB for the simulator dropdown.
 */
export async function fetchProducts() {
  const response = await fetch(`${API_BASE_URL}/products`);
  if (!response.ok) {
    throw new Error('Failed to load products from the server.');
  }
  return response.json();
}

/**
 * Fetches saved scenarios filtered by archive state.
 */
export async function fetchScenarios(archived = false) {
  const response = await fetch(`${API_BASE_URL}?archived=${archived}`);
  if (!response.ok) {
    throw new Error('Failed to load saved scenarios.');
  }
  return response.json();
}

/**
 * Saves a new what-if scenario along with its parameters and results.
 */
export async function createScenario(payload) {
  const response = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message = errorBody?.message || 'Failed to save scenario.';
    throw new Error(message);
  }
  return response.json();
}

/**
 * Archives or restores an existing scenario without deleting it.
 */
export async function toggleArchiveScenario(scenarioId, archived = true) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(scenarioId)}/archive?archived=${archived}`,
    { method: 'PATCH' }
  );
  if (!response.ok) {
    throw new Error('Failed to update scenario archive status.');
  }
  return response.json();
}

/**
 * Permanently deletes a scenario and its linked records.
 */
export async function deleteScenario(scenarioId) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(scenarioId)}`,
    { method: 'DELETE' }
  );
  if (!response.ok) {
    throw new Error('Failed to delete scenario.');
  }
}
import keycloak, { initializeKeycloak } from '../auth/keycloak';

const API_BASE_URL = 'http://localhost:8080/api/scenarios';

async function buildHeaders(extraHeaders = {}, token = null) {
  let authToken = token;

  if (!authToken) {
    try {
      await initializeKeycloak();
    } catch {
      // Ignore if already initialized by AuthContext.
    }

    if (keycloak.authenticated) {
      try {
        await keycloak.updateToken(30);
      } catch {
        // Fall back to existing token if refresh fails.
      }
    }

    authToken = keycloak.token;
  }

  return {
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...extraHeaders,
  };
}

/**
 * Fetches all products from Neon DB for the simulator dropdown.
 */
export async function fetchProducts() {
  const response = await fetch(`${API_BASE_URL}/products`, {
    headers: await buildHeaders(),
  });
  if (!response.ok) {
    throw new Error('Failed to load products from the server.');
  }
  return response.json();
}

/**
 * Fetches saved scenarios filtered by archive state.
 */
export async function fetchScenarios(archived = false) {
  const response = await fetch(`${API_BASE_URL}?archived=${archived}`, {
    headers: await buildHeaders(),
  });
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
    headers: await buildHeaders({ 'Content-Type': 'application/json' }),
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
    {
      method: 'PATCH',
      headers: await buildHeaders(),
    }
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
    {
      method: 'DELETE',
      headers: await buildHeaders(),
    }
  );
  if (!response.ok) {
    throw new Error('Failed to delete scenario.');
  }
}
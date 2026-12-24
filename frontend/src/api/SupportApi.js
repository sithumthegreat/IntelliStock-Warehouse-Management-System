/*
SUPPORT API CLIENT
Owner: Dahami Dias (Index: 245022A)
Purpose: Centralizes HTTP calls for role-based Help & Support ticket CRUD
operations and Administrator responses.
*/

import keycloak, { initializeKeycloak } from '../auth/keycloak';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const SUPPORT_BASE_URL = `${API_BASE_URL}/support`;

/**
 * Builds headers including the Keycloak Bearer token when available.
 * Waits for Keycloak initialization and refreshes the token if it expires soon.
 */

async function buildHeaders(extraHeaders = {}, token = null) {
  let authToken = token;

  if (!authToken) {
    try {
      await initializeKeycloak();
    } catch {
      // Ignore if already handled by AuthContext.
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
 * Parses an HTTP response and throws a readable error message on failure.
 */
async function handleResponse(response, fallbackMessage) {
  if (!response.ok) {
    let errorMessage = fallbackMessage;
    try {
      const errorBody = await response.json();
      if (errorBody?.message) {
        errorMessage = errorBody.message;
      }
    } catch {
      // Keep fallback message when response body is not JSON.
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchSupportTickets(status = 'ALL', role = '', token = null) {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  if (role) params.set('role', role);

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${SUPPORT_BASE_URL}/tickets${query}`, {
    headers: await buildHeaders({}, token),
  });
  return handleResponse(response, 'Failed to load support tickets.');
}

export async function createSupportTicket(payload, token = null) {
  const response = await fetch(`${SUPPORT_BASE_URL}/tickets`, {
    method: 'POST',
    headers: await buildHeaders({ 'Content-Type': 'application/json' }, token),
    body: JSON.stringify(payload),
  });
  return handleResponse(response, 'Failed to submit support ticket.');
}

export async function updateSupportTicket(ticketId, payload, token = null) {
  const response = await fetch(
    `${SUPPORT_BASE_URL}/tickets/${encodeURIComponent(ticketId)}`,
    {
      method: 'PUT',
      headers: await buildHeaders({ 'Content-Type': 'application/json' }, token),
      body: JSON.stringify(payload),
    }
  );
  return handleResponse(response, 'Failed to update support ticket.');
}

export async function respondToSupportTicket(ticketId, payload, token = null) {
  const response = await fetch(
    `${SUPPORT_BASE_URL}/tickets/${encodeURIComponent(ticketId)}/respond`,
    {
      method: 'PATCH',
      headers: await buildHeaders({ 'Content-Type': 'application/json' }, token),
      body: JSON.stringify(payload),
    }
  );
  return handleResponse(response, 'Failed to save administrator response.');
}

export async function updateSupportTicketStatus(ticketId, status, token = null) {
  const response = await fetch(
    `${SUPPORT_BASE_URL}/tickets/${encodeURIComponent(ticketId)}/status`,
    {
      method: 'PATCH',
      headers: await buildHeaders({ 'Content-Type': 'application/json' }, token),
      body: JSON.stringify({ status }),
    }
  );
  return handleResponse(response, 'Failed to update ticket status.');
}

export async function deleteSupportTicket(ticketId, token = null) {
  const response = await fetch(
    `${SUPPORT_BASE_URL}/tickets/${encodeURIComponent(ticketId)}`,
    {
      method: 'DELETE',
      headers: await buildHeaders({}, token),
    }
  );
  return handleResponse(response, 'Failed to delete support ticket.');
}
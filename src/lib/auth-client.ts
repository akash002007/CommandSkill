"use client";

/**
 * Builds request headers for client-side API calls, attaching a Bearer token
 * from localStorage when present so cookie-less / cross-context sessions work reliably.
 */
export function getClientAuthHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (typeof window !== "undefined") {
    try {
      const token = window.localStorage.getItem("commandskill_access_token");
      if (token && !headers.Authorization && !headers.authorization) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }
  return headers;
}


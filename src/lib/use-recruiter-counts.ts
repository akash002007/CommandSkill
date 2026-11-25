"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getClientAuthHeaders } from "@/lib/auth-client";

export const RECRUITER_APPS_UPDATED_EVENT = "commandskill:recruiter-apps-updated";

const REVIEW_PENDING_STATUSES = new Set([
  "SUBMITTED",
  "ELIGIBLE",
  "REQUIRES_MANUAL_REVIEW",
  "PENDING",
  "APPLIED",
  "UNDER REVIEW",
  "UNDER_REVIEW",
]);

export function countApplicationsNeedingReview(
  applications: ReadonlyArray<{ status?: string | null }>
): number {
  if (!Array.isArray(applications) || applications.length === 0) {
    return 0;
  }
  let count = 0;
  for (const app of applications) {
    const normalized = (app.status || "").trim().toUpperCase();
    if (REVIEW_PENDING_STATUSES.has(normalized)) {
      count += 1;
    }
  }
  return count;
}

// Module-level deduplication & short cache to prevent duplicate network calls
// across React StrictMode remounts or multiple UI listeners.
let inflightCountsPromise: Promise<number> | null = null;
let cachedPendingCount: { value: number; fetchedAt: number } | null = null;
const COUNTS_CACHE_TTL_MS = 3000;

async function fetchPendingReviewCount(force = false): Promise<number> {
  const now = Date.now();
  if (!force && cachedPendingCount && now - cachedPendingCount.fetchedAt < COUNTS_CACHE_TTL_MS) {
    return cachedPendingCount.value;
  }
  if (!force && inflightCountsPromise) {
    return inflightCountsPromise;
  }

  inflightCountsPromise = (async () => {
    try {
      const res = await fetch("/api/recruiter/applications?countsOnly=1", {
        cache: "no-store",
        headers: getClientAuthHeaders(),
      });
      if (!res.ok) {
        return 0;
      }
      const data = await res.json();
      const count =
        typeof data?.pendingReviewCount === "number"
          ? data.pendingReviewCount
          : countApplicationsNeedingReview(Array.isArray(data?.applications) ? data.applications : []);
      cachedPendingCount = { value: count, fetchedAt: Date.now() };
      return count;
    } catch {
      return 0;
    } finally {
      inflightCountsPromise = null;
    }
  })();

  return inflightCountsPromise;
}

export function notifyRecruiterAppsUpdated(): void {
  cachedPendingCount = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(RECRUITER_APPS_UPDATED_EVENT));
  }
}

export interface RecruiterActionCounts {
  pendingReviewCount: number;
  isLoading: boolean;
  refresh: () => void;
}

export function useRecruiterActionCounts(enabled: boolean): RecruiterActionCounts {
  const [pendingReviewCount, setPendingReviewCount] = useState<number>(
    enabled && cachedPendingCount ? cachedPendingCount.value : 0
  );
  const [isLoading, setIsLoading] = useState<boolean>(enabled);

  const fetchCounts = useCallback(
    async (force = false) => {
      if (!enabled) {
        setPendingReviewCount(0);
        setIsLoading(false);
        return;
      }

      const count = await fetchPendingReviewCount(force);
      setPendingReviewCount(count);
      setIsLoading(false);
    },
    [enabled]
  );

  useEffect(() => {
    let active = true;
    if (!enabled) {
      setPendingReviewCount(0);
      setIsLoading(false);
      return;
    }

    fetchPendingReviewCount(false).then((count) => {
      if (active) {
        setPendingReviewCount(count);
        setIsLoading(false);
      }
    });

    if (typeof window === "undefined") return;

    const handleUpdated = () => {
      fetchPendingReviewCount(true).then((count) => {
        if (active) setPendingReviewCount(count);
      });
    };

    const handleFocus = () => {
      fetchPendingReviewCount(false).then((count) => {
        if (active) setPendingReviewCount(count);
      });
    };

    window.addEventListener(RECRUITER_APPS_UPDATED_EVENT, handleUpdated);
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      window.removeEventListener(RECRUITER_APPS_UPDATED_EVENT, handleUpdated);
      window.removeEventListener("focus", handleFocus);
    };
  }, [enabled]);

  const refresh = useCallback(() => {
    fetchCounts(true);
  }, [fetchCounts]);

  return useMemo(
    () => ({
      pendingReviewCount,
      isLoading,
      refresh,
    }),
    [pendingReviewCount, isLoading, refresh]
  );
}

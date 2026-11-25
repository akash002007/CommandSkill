"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export const COLLEGE_VERIFICATIONS_UPDATED_EVENT =
  "commandskill:college-verifications-updated";

export interface CollegeVerificationStudentLike {
  verificationStatus?: string | null;
}

export interface CollegeVerificationPayloadLike {
  students?: ReadonlyArray<CollegeVerificationStudentLike> | null;
  summary?: {
    pendingCount?: number | null;
  } | null;
}

export function countPendingCollegeVerifications(
  payload: CollegeVerificationPayloadLike | null | undefined
): number {
  if (!payload || typeof payload !== "object") {
    return 0;
  }

  if (Array.isArray(payload.students)) {
    let count = 0;
    for (const student of payload.students) {
      const normalized = String(student?.verificationStatus || "")
        .trim()
        .toLowerCase();
      if (normalized === "pending" || normalized.includes("review")) {
        count += 1;
      }
    }
    return count;
  }

  const rawSummaryCount = payload.summary?.pendingCount;
  if (typeof rawSummaryCount === "number" && Number.isFinite(rawSummaryCount)) {
    return Math.max(0, Math.round(rawSummaryCount));
  }

  return 0;
}

export function notifyCollegeVerificationsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(COLLEGE_VERIFICATIONS_UPDATED_EVENT));
  }
}

export interface CollegeActionCounts {
  pendingVerificationsCount: number;
  isLoading: boolean;
  refresh: () => void;
}

export function useCollegeActionCounts(enabled: boolean): CollegeActionCounts {
  const [pendingVerificationsCount, setPendingVerificationsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);

  const fetchCounts = useCallback(async () => {
    if (!enabled) {
      setPendingVerificationsCount(0);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/college/verification", {
        cache: "no-store",
      });
      if (!res.ok) {
        setPendingVerificationsCount(0);
        return;
      }
      const data = await res.json();
      setPendingVerificationsCount(countPendingCollegeVerifications(data));
    } catch {
      // Keep zero on network failure rather than showing hardcoded fallback counts
      setPendingVerificationsCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    fetchCounts();

    if (!enabled || typeof window === "undefined") return;

    const handleUpdated = () => {
      fetchCounts();
    };

    window.addEventListener(COLLEGE_VERIFICATIONS_UPDATED_EVENT, handleUpdated);
    window.addEventListener("focus", handleUpdated);

    return () => {
      window.removeEventListener(COLLEGE_VERIFICATIONS_UPDATED_EVENT, handleUpdated);
      window.removeEventListener("focus", handleUpdated);
    };
  }, [enabled, fetchCounts]);

  return useMemo(
    () => ({
      pendingVerificationsCount,
      isLoading,
      refresh: fetchCounts,
    }),
    [pendingVerificationsCount, isLoading, fetchCounts]
  );
}


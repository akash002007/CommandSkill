"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RECRUITER_SIDEBAR_COLLAPSE_STORAGE_KEY,
  RECRUITER_SIDEBAR_SYNC_EVENT,
  expandActiveRecruiterGroup,
  type LegacyRecruiterNavGroup,
} from "./recruiter-legacy-nav";

function readStoredCollapsedGroups(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(RECRUITER_SIDEBAR_COLLAPSE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function areMapsEqual(a: Record<string, boolean>, b: Record<string, boolean>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (Boolean(a[key]) !== Boolean(b[key])) return false;
  }
  return true;
}

function writeStoredCollapsedGroups(next: Record<string, boolean>) {
  try {
    localStorage.setItem(RECRUITER_SIDEBAR_COLLAPSE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(RECRUITER_SIDEBAR_SYNC_EVENT, { detail: next }));
  } catch {
    // Ignore localStorage / dispatch failures
  }
}

export function useRecruiterCollapsedGroups(
  navGroups: LegacyRecruiterNavGroup[],
  pathname: string,
  enabled = true
) {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const collapsedRef = useRef<Record<string, boolean>>({});
  const hasHydratedRef = useRef(false);
  const groupsRef = useRef(navGroups);
  groupsRef.current = navGroups;

  // Initial hydration + active-route auto-expand on mount and route navigation
  useEffect(() => {
    if (!enabled) return;

    const base = hasHydratedRef.current
      ? collapsedRef.current
      : readStoredCollapsedGroups();
    hasHydratedRef.current = true;

    const next = expandActiveRecruiterGroup(base, groupsRef.current, pathname);
    if (!areMapsEqual(collapsedRef.current, next)) {
      collapsedRef.current = next;
      setCollapsedGroups(next);
    }
    if (next !== base) {
      writeStoredCollapsedGroups(next);
    }
  }, [enabled, pathname]);

  // Keep desktop sidebar, hamburger drawer, and mobile More drawer in sync
  useEffect(() => {
    if (!enabled) return;

    const handleSync = (evt: Event) => {
      const customEvt = evt as CustomEvent<Record<string, boolean>>;
      const detail = customEvt.detail;
      if (detail && typeof detail === "object" && !areMapsEqual(collapsedRef.current, detail)) {
        collapsedRef.current = detail;
        setCollapsedGroups(detail);
      }
    };

    const handleStorage = (evt: StorageEvent) => {
      if (evt.key === RECRUITER_SIDEBAR_COLLAPSE_STORAGE_KEY) {
        const stored = readStoredCollapsedGroups();
        if (!areMapsEqual(collapsedRef.current, stored)) {
          collapsedRef.current = stored;
          setCollapsedGroups(stored);
        }
      }
    };

    window.addEventListener(RECRUITER_SIDEBAR_SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(RECRUITER_SIDEBAR_SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, [enabled]);

  const toggleGroupCollapse = useCallback((collapseKey: string) => {
    const base = hasHydratedRef.current
      ? collapsedRef.current
      : readStoredCollapsedGroups();
    hasHydratedRef.current = true;
    const next = { ...base, [collapseKey]: !base[collapseKey] };
    collapsedRef.current = next;
    setCollapsedGroups(next);
    writeStoredCollapsedGroups(next);
  }, []);

  return { collapsedGroups, toggleGroupCollapse };
}

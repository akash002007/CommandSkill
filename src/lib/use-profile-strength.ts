"use client";

import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  getProfileStrength,
  getProfileStrengthBreakdown,
  type ProfileStrengthCriterion,
} from "@/lib/profile-strength";
import type { StudentProfile } from "@/types";

export interface UseProfileStrengthResult {
  strength: number | null;
  isLoading: boolean;
  hasData: boolean;
  isComplete: boolean;
  breakdown: ProfileStrengthCriterion[];
  student: StudentProfile | null;
}

/**
 * Shared client hook deriving student Profile Strength from AuthContext (single source of truth).
 * Updates immediately when the student's profile changes without requiring a full reload.
 */
export function useProfileStrength(): UseProfileStrengthResult {
  const { user, isLoaded } = useAuth();

  return useMemo(() => {
    if (!isLoaded) {
      return {
        strength: null,
        isLoading: true,
        hasData: false,
        isComplete: false,
        breakdown: [],
        student: null,
      };
    }

    const isStudent = Boolean(user && (user.role || "").toLowerCase() === "student");
    const student = isStudent ? (user as StudentProfile) : null;

    if (!student) {
      return {
        strength: null,
        isLoading: false,
        hasData: false,
        isComplete: false,
        breakdown: [],
        student: null,
      };
    }

    const strength = getProfileStrength(student);
    const breakdown = getProfileStrengthBreakdown(student);

    return {
      strength,
      isLoading: false,
      hasData: true,
      isComplete: strength === 100,
      breakdown,
      student,
    };
  }, [user, isLoaded]);
}


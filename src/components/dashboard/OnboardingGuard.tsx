"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StudentProfile } from "@/types";
import { getDashboardOnboardingRedirect } from "@/lib/onboarding-workflow";
import { Loader2 } from "lucide-react";

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { user, role, isLoaded, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    const resolvedRole = (user.role || role || "").toUpperCase();

    // Student onboarding restrictions apply ONLY to STUDENT accounts on student dashboard routes.
    // Recruiters, company admins, college admins, and platform/verification staff are never routed to student verification.
    if (resolvedRole !== "STUDENT" || pathname.startsWith("/dashboard/recruiter")) {
      setCanRender(true);
      return;
    }

    // For students: enforce centralized onboarding workflow prerequisites
    const student = user as StudentProfile;
    const redirectPath = getDashboardOnboardingRedirect(student);
    if (redirectPath) {
      setCanRender(false);
      router.replace(redirectPath);
      return;
    }

    setCanRender(true);
  }, [user, role, isLoaded, isAuthenticated, router, pathname]);

  if (!isLoaded || !canRender) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <p className="text-xs text-muted-foreground font-medium">
          Loading workspace...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StudentProfile } from "@/types";
import { getDashboardOnboardingRedirect } from "@/lib/onboarding-workflow";
import { Clock3, Loader2, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { canAccessStudentFeatures } from "@/lib/student-access-policy";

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

  const studentRequiresReview = user?.role?.toUpperCase() === "STUDENT" && !canAccessStudentFeatures(user);
  if (studentRequiresReview) {
    if (getDashboardOnboardingRedirect(user as StudentProfile)) return null;
    if (pathname !== "/dashboard/documents") return <ReviewWorkspace />;
  }

  return <>{children}</>;
}

function ReviewWorkspace() {
  const { user, isDemo, refreshUserSession, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const refresh = () => { void refreshUserSession(); };
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
    };
  }, [refreshUserSession]);

  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
      <header className="mb-8 flex items-center justify-between">
        <span className="font-bold">{isDemo ? "Student workspace" : "Student verification"}</span>
        <button className="text-sm underline" onClick={logout}>Sign out</button>
      </header>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <Clock3 className="mb-4 text-amber-500" aria-hidden />
        <h1 className="text-2xl font-bold">Your student ID is under review</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {user?.name}, your profile is saved. You can edit it or check your documents while you wait.
        </p>
        <div className="my-6 flex flex-wrap gap-3 text-sm font-semibold">
          <Link className="rounded-xl bg-blue-600 px-4 py-3 text-white" href="/onboarding?step=profile">Edit profile</Link>
          <Link className="rounded-xl border border-border px-4 py-3" href="/dashboard/documents">My documents</Link>
        </div>
        <h2 className="mb-2 font-semibold">Available after approval</h2>
        <ul className="divide-y divide-border text-sm text-muted-foreground">
          {["Career DNA", "Internship and job applications", "Connected accounts", "Recruitment, assessments and interviews", "Messages and communities"].map(label => (
            <li key={label} className="flex items-center gap-3 py-3">
              <LockKeyhole size={16} aria-hidden />{label}
            </li>
          ))}
        </ul>
        <button disabled={checking} className="mt-5 text-sm font-semibold text-blue-600" onClick={async () => {
          setChecking(true);
          try { await refreshUserSession(); } finally { setChecking(false); }
        }}>{checking ? "Checking…" : "Check review status"}</button>
      </section>
    </main>
  );
}

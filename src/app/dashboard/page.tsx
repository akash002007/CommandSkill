"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
  CalendarCheck2,
  ChevronRight,
  ClipboardList,
  Code2,
  Layers,
  Trophy,
  Video,
  AlertCircle,
  RefreshCw,
  Bell,
  ArrowRight,
  Building2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { cn, getTimeAwareGreeting } from "@/lib/utils";
import { CareerDNASummaryCard } from "@/components/dashboard/CareerDNASummaryCard";
import { canAccessStudentFeatures, normalizeVerificationStatus } from "@/lib/student-access-policy";
import { RejectedAccountScreen } from "@/components/shared/RejectedAccountScreen";
import { CompanyLogo } from "@/components/shared/CompanyLogo";
import { getClientAuthHeaders } from "@/lib/auth-client";
import { useProfileStrength } from "@/lib/use-profile-strength";
import { shouldShowDashboardProfileStrengthCard } from "@/lib/profile-strength";
import { StudentProfile } from "@/types";

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTimelineDateLabel(dateStr?: string): { header: string; shortDate: string } {
  if (!dateStr) {
    return { header: "UPCOMING", shortDate: "Scheduled" };
  }
  const now = new Date();
  const todayIso = formatLocalIsoDate(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowIso = formatLocalIsoDate(tomorrow);

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);

  const shortDate = Number.isNaN(parsed.getTime())
    ? dateStr
    : parsed
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
        .toUpperCase();

  if (dateStr.trim() === todayIso) {
    return { header: "TODAY", shortDate: "Today" };
  }
  if (dateStr.trim() === tomorrowIso) {
    return { header: "TOMORROW", shortDate: "Tomorrow" };
  }
  return { header: shortDate, shortDate };
}

function formatDriveStatusBadge(rawStatus?: string): string {
  const s = (rawStatus || "OPEN").toUpperCase();
  if (s === "APPLICATIONS_OPEN") return "APPLICATION OPEN";
  if (s === "SELECTION_IN_PROGRESS") return "SELECTION ACTIVE";
  return s.replace(/_/g, " ");
}

function getPipelineBadgeClass(rawStatus?: string): string {
  const s = (rawStatus || "").toUpperCase();
  if (s === "SELECTED") {
    return "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
  }
  if (s === "IN_SELECTION" || s === "SHORTLISTED" || s === "INTERVIEW" || s === "ELIGIBLE") {
    return "bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25";
  }
  if (s === "REJECTED" || s === "ELIGIBILITY_FAILED") {
    return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
  }
  return "bg-muted dark:bg-white/[0.06] text-muted-foreground border-border/70 dark:border-white/[0.08]";
}

export default function DashboardHomePage() {
  const router = useRouter();
  const { user, role, isLoaded } = useAuth();
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
  } = useData();
  const {
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
  } = useProfileStrength();

  const normRole = (role || "STUDENT").toUpperCase();
  const isRecruiter = ["RECRUITER", "COMPANY_ADMIN"].includes(normRole);

  const [greeting, setGreeting] = useState("Good morning");
  const [overviewData, setOverviewData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/overview", {
        headers: getClientAuthHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setOverviewData(data.overview);
      } else {
        setError("Unable to load latest recruitment dashboard data.");
      }
    } catch (err) {
      console.error("Failed to load student overview:", err);
      setError("Network error connecting to student overview service.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && isRecruiter) {
      router.replace("/dashboard/recruiter");
    }
  }, [isLoaded, isRecruiter, router]);

  useEffect(() => {
    if (!isRecruiter) {
      setGreeting(getTimeAwareGreeting(new Date()));
      fetchOverview();
    }
  }, [isRecruiter, fetchOverview]);

  const appliedDriveIds = useMemo(() => {
    const ids = new Set<string>();
    const apps = overviewData?.activeApplications;
    if (Array.isArray(apps)) {
      for (const app of apps) {
        if (app?.driveId) ids.add(String(app.driveId));
      }
    }
    return ids;
  }, [overviewData?.activeApplications]);

  if (isLoaded && isRecruiter) {
    return null;
  }

  const student = user as StudentProfile | null;
  const normVerif = normalizeVerificationStatus(student?.verificationStatus);

  if (normVerif === "REJECTED") {
    return <RejectedAccountScreen />;
  }

  const isUnderManualReview =
    normVerif === "MANUAL_REVIEW_REQUESTED" || normVerif === "UNDER_REVIEW";

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : "there";

  const kpis = overviewData?.kpis || {
    activeApplicationsCount: 0,
    upcomingAssessmentsCount: 0,
    upcomingInterviewsCount: 0,
    selectedCount: 0,
    openDrivesCount: 0,
  };

  const upcomingEvents: any[] = Array.isArray(overviewData?.upcomingEvents)
    ? overviewData.upcomingEvents
    : [];
  const recommendedDrives: any[] = Array.isArray(overviewData?.recommendedDrives)
    ? overviewData.recommendedDrives
    : [];
  const activeApplications: any[] = Array.isArray(overviewData?.activeApplications)
    ? overviewData.activeApplications
    : [];

  const recentNotifications = notifications.slice(0, 4);

  const showProfileCompletionBanner =
    !isStrengthLoading &&
    profileStrength !== null &&
    shouldShowDashboardProfileStrengthCard({
      strength: profileStrength,
      isLoading: false,
      hasData: hasStrengthData,
    });

  const statCards = [
    {
      id: "active-applications",
      label: "Active Applications",
      value: kpis.activeApplicationsCount,
      href: "/dashboard/applications",
      icon: Code2,
    },
    {
      id: "recruitment-drives",
      label: "Recruitment Drives",
      value: kpis.openDrivesCount,
      href: "/dashboard/drives",
      icon: Layers,
    },
    {
      id: "interviews-scheduled",
      label: "Interviews Scheduled",
      value: kpis.upcomingInterviewsCount,
      href: "/dashboard/interviews",
      icon: CalendarCheck2,
    },
    {
      id: "offers-received",
      label: "Offers Received",
      value: kpis.selectedCount,
      href: "/dashboard/results",
      icon: Trophy,
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* 1. Header Row: Greeting + Subtitle on Left, Notifications & Avatar on Right */}
      <header className="flex items-start sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl sm:text-[26px] font-bold tracking-tight text-foreground leading-tight">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Track your progress, strengthen your profile, and take the next step in your career.
          </p>
        </div>

        {/* Notifications + Profile Action (matches reference screenshot top-right) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              title="Notifications"
              className={cn(
                "relative w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                isNotifOpen
                  ? "bg-muted text-foreground border-border"
                  : "bg-card dark:bg-white/[0.04] text-muted-foreground hover:text-foreground border-border/80 dark:border-white/[0.08]"
              )}
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-background">
                  {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsNotifOpen(false)}
                />
                <div className="fixed inset-x-3 top-[4.25rem] sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-88 rounded-2xl bg-card dark:bg-[#111521] border border-border dark:border-white/[0.08] shadow-2xl z-50 overflow-hidden animate-fade-in">
                  <div className="p-3.5 border-b border-border/70 dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-foreground">Notifications</span>
                      {unreadNotificationsCount > 0 && (
                        <Badge variant="blue" size="sm">
                          {unreadNotificationsCount} New
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllNotificationsAsRead()}
                          className="text-[11px] text-muted-foreground hover:text-foreground font-semibold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      <Link
                        href="/dashboard/notifications"
                        onClick={() => setIsNotifOpen(false)}
                        className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        View All
                      </Link>
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-border/60 dark:divide-white/[0.06]">
                    {recentNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground">
                        No notifications to display.
                      </div>
                    ) : (
                      recentNotifications.map((notif) => (
                        <button
                          type="button"
                          key={notif.id}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            setIsNotifOpen(false);
                            if ((notif as any).actionUrl) {
                              router.push((notif as any).actionUrl);
                            }
                          }}
                          className={cn(
                            "w-full text-left p-3 text-xs transition-colors hover:bg-muted/40 dark:hover:bg-white/[0.03] flex items-start gap-2.5 cursor-pointer",
                            !notif.isRead && "bg-blue-500/5"
                          )}
                        >
                          <div
                            className={cn(
                              "w-2 h-2 rounded-full mt-1.5 shrink-0",
                              notif.isRead ? "bg-muted-foreground/30" : "bg-blue-500"
                            )}
                          />
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <p className="font-semibold text-foreground text-xs line-clamp-1">
                              {notif.title}
                            </p>
                            <p className="text-muted-foreground text-[11px] line-clamp-2">
                              {(notif as any).description || (notif as any).message}
                            </p>
                            <span className="text-[10px] text-muted-foreground/70">
                              {notif.timestamp}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <Link
            href="/dashboard/profile"
            title="Account profile"
            aria-label="Account profile"
            className="shrink-0 group rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Avatar
              src={user?.avatar}
              name={user?.name || "Student"}
              size="sm"
              className="ring-2 ring-blue-500/30 group-hover:ring-blue-500 transition-all"
            />
          </Link>
        </div>
      </header>

      {/* Restricted Student Workspace (Manual Review) */}
      {isUnderManualReview && !canAccessStudentFeatures(student) && (
        <Card className="p-5 sm:p-6 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/20 pb-3.5">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground">
                Account Verification Under Review
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {student?.verificationRequest?.documentName || "Student Verification Document"} ·{" "}
                {student?.verificationRequest?.submittedAt || "Recently Submitted"}
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-amber-500/40 text-amber-600 dark:text-amber-300 font-semibold px-3 py-1 bg-amber-500/10 text-xs w-fit shrink-0"
            >
              {normVerif === "UNDER_REVIEW" ? "Under Review" : "Manual Review Requested"}
            </Badge>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <p className="text-muted-foreground">
              Career DNA, Connected Accounts, and Applications unlock automatically once verified.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link href="/onboarding?step=overview">
                <Button size="sm" className="text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white">
                  Review Status
                </Button>
              </Link>
              <Link href="/dashboard/documents">
                <Button size="sm" variant="outline" className="text-xs font-semibold">
                  View Documents
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Conditional Profile Strength Strip (Strictly hidden at >= 90%, zero placeholder gap) */}
      {showProfileCompletionBanner && (
        <Link
          href="/dashboard/profile"
          data-testid="dashboard-profile-completion-card"
          className="block rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] hover:border-blue-500/35 p-4 transition-colors"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Profile Strength
                  </span>
                  <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    {profileStrength}%
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Complete your profile above 90% to boost recruiter shortlisting visibility.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="w-28 sm:w-36 h-1.5 rounded-full bg-muted dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${profileStrength}%` }}
                />
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </Link>
      )}

      {/* Overview Fetch Error Banner */}
      {error && (
        <Card className="p-4 rounded-2xl border border-rose-500/25 bg-rose-50/40 dark:bg-rose-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOverview}
            className="text-xs font-semibold shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </Card>
      )}

      {/* 2. Compact Career DNA Summary Card */}
      <CareerDNASummaryCard userId={user?.id} />

      {/* 3. Recruitment Overview: 4 Horizontal KPI Cards */}
      <section aria-label="Recruitment overview metrics">
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.id}
                href={card.href}
                data-testid={`kpi-card-${card.id}`}
                className="group rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] hover:border-blue-500/35 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors min-w-0"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    {isLoading ? (
                      <div className="w-8 h-6 rounded bg-muted animate-pulse mb-1" />
                    ) : (
                      <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                        {card.value}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground mt-1 truncate">
                      {card.label}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-foreground transition-colors shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-w-0">
        {/* Left Column (7 cols): Active Recruitment Drives */}
        <section
          aria-label="Active recruitment drives"
          className="lg:col-span-7 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] p-4 sm:p-5 space-y-4 min-w-0"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                  Active Recruitment Drives
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Explore and apply to the latest opportunities matching your profile.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/drives"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-1"
            >
              <span>View All Drives</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3.5">
            {isLoading ? (
              [1, 2].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl border border-border/60 dark:border-white/[0.07] bg-muted/20 dark:bg-[#131926]/80 space-y-3 animate-pulse"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-muted shrink-0" />
                      <div className="space-y-1.5">
                        <div className="w-28 h-4 rounded bg-muted" />
                        <div className="w-40 h-3 rounded bg-muted/70" />
                      </div>
                    </div>
                    <div className="w-24 h-5 rounded-full bg-muted shrink-0" />
                  </div>
                  <div className="w-3/4 h-4 rounded bg-muted" />
                  <div className="w-full h-8 rounded bg-muted/60" />
                </div>
              ))
            ) : recommendedDrives.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-border dark:border-white/[0.08] text-center space-y-2">
                <Building2 className="w-7 h-7 text-muted-foreground/60 mx-auto" />
                <p className="text-sm font-semibold text-foreground">
                  No Recruitment Drives Available
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Check back soon or browse all drives to see upcoming campus and off-campus listings.
                </p>
              </div>
            ) : (
              recommendedDrives.slice(0, 3).map((drive: any) => {
                const isApplied = appliedDriveIds.has(String(drive.id));
                const skills: string[] = Array.isArray(drive.eligibilityCriteria?.requiredSkills)
                  ? drive.eligibilityCriteria.requiredSkills.slice(0, 3)
                  : [];

                return (
                  <article
                    key={drive.id}
                    className="p-4 rounded-xl border border-border/75 dark:border-white/[0.07] bg-muted/20 dark:bg-[#131926]/85 hover:border-blue-500/35 transition-colors space-y-3 min-w-0"
                  >
                    {/* Top Row: Logo + Company & Meta + Status Pill */}
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-background dark:bg-white/[0.04] border border-border/70 dark:border-white/[0.08] shrink-0 p-1 flex items-center justify-center">
                          <CompanyLogo src={drive.companyLogo} company={drive.company} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {drive.company}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {drive.location} · {drive.workMode} · {drive.salaryStipend}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border whitespace-nowrap shrink-0",
                          isApplied
                            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25"
                        )}
                      >
                        {isApplied ? "APPLIED" : formatDriveStatusBadge(drive.status)}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm sm:text-[15px] font-bold text-foreground leading-snug line-clamp-1">
                        {drive.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {drive.description}
                      </p>
                    </div>

                    {/* Bottom Row: Skills + Primary Action */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5 min-w-0">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2.5 py-1 rounded-md bg-muted/70 dark:bg-white/[0.05] border border-border/60 dark:border-white/[0.07] text-[11px] font-medium text-muted-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>

                      <Link
                        href={`/dashboard/drives/${drive.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto"
                      >
                        <span>{isApplied ? "View Application" : "Check Eligibility & Apply"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column (5 cols): Recruitment Timeline & Application Pipeline */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          {/* Top Card: Recruitment Timeline */}
          <section
            aria-label="Recruitment timeline"
            className="rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] p-4 sm:p-5 space-y-4 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight truncate">
                  Recruitment Timeline
                </h2>
              </div>

              <Link
                href="/dashboard/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>View Calendar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-xl bg-muted/40" />
                <div className="h-16 rounded-xl bg-muted/40" />
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border dark:border-white/[0.08] rounded-xl">
                <p className="font-semibold text-foreground/90">No upcoming schedule events</p>
                <p className="mt-0.5 text-[11px]">
                  Scheduled assessments and interviews will appear here.
                </p>
              </div>
            ) : (
              <div className="relative pl-5 space-y-3.5 before:absolute before:left-[5px] before:top-1.5 before:bottom-2 before:w-px before:bg-border dark:before:bg-white/[0.08]">
                {upcomingEvents.slice(0, 3).map((evt: any, idx: number) => {
                  const isFinal =
                    Boolean(evt.isFinalRound) ||
                    (evt.badge || "").toLowerCase().includes("final");
                  const { header, shortDate } = formatTimelineDateLabel(evt.date);
                  const EventIcon =
                    evt.type === "INTERVIEW"
                      ? Video
                      : evt.type === "ASSESSMENT"
                      ? ClipboardList
                      : Calendar;

                  return (
                    <div key={evt.id} className="relative min-w-0">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute -left-5 top-1 w-2.5 h-2.5 rounded-full ring-4 ring-card dark:ring-[#0f1420]",
                          isFinal
                            ? "bg-rose-500"
                            : idx === 0
                            ? "bg-blue-500"
                            : "bg-blue-500/60"
                        )}
                      />

                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        {header}
                      </span>

                      <Link
                        href={evt.link || "/dashboard/calendar"}
                        className="block group min-w-0"
                      >
                        <div
                          className={cn(
                            "p-3 rounded-xl border flex items-start justify-between gap-2.5 transition-colors min-w-0",
                            isFinal
                              ? "bg-rose-500/[0.06] border-rose-500/25 hover:border-rose-500/45"
                              : "bg-muted/20 dark:bg-[#131926]/75 border-border/75 dark:border-white/[0.07] hover:border-blue-500/35"
                          )}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <div
                              className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border",
                                isFinal
                                  ? "bg-rose-500/10 border-rose-500/20 text-rose-500"
                                  : "bg-background dark:bg-white/[0.04] border-border/60 dark:border-white/[0.08] text-blue-600 dark:text-blue-400"
                              )}
                            >
                              <EventIcon className="w-3.5 h-3.5" />
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-foreground leading-snug line-clamp-1 break-words">
                                  {evt.title}
                                </span>
                                {isFinal && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/25 text-[10px] font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0">
                                    Final Round
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground line-clamp-1 break-words">
                                {evt.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div
                              className={cn(
                                "text-xs font-semibold tabular-nums whitespace-nowrap",
                                isFinal
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-blue-600 dark:text-blue-400"
                              )}
                            >
                              {evt.time || "Scheduled"}
                            </div>
                            <span className="text-[10px] text-muted-foreground block mt-0.5 whitespace-nowrap">
                              {shortDate}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            <Link
              href="/dashboard/calendar"
              className="w-full py-2.5 rounded-xl border border-border/80 dark:border-white/[0.08] bg-muted/25 dark:bg-white/[0.03] hover:bg-muted/50 dark:hover:bg-white/[0.06] text-xs font-semibold text-foreground flex items-center justify-center transition-colors"
            >
              View Calendar
            </Link>
          </section>

          {/* Bottom Card: Application Pipeline */}
          <section
            aria-label="Application pipeline"
            className="rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] p-4 sm:p-5 space-y-3.5 min-w-0"
          >
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                    Application Pipeline
                  </h2>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Your current recruitment stage.
                  </p>
                </div>
              </div>

              <Link
                href="/dashboard/applications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
              >
                <span>Full Pipeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {isLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-14 rounded-xl bg-muted/40" />
                  <div className="h-14 rounded-xl bg-muted/40" />
                </div>
              ) : activeApplications.length === 0 ? (
                <div className="p-5 text-center text-xs text-muted-foreground border border-dashed border-border dark:border-white/[0.08] rounded-xl">
                  No applications submitted yet.
                </div>
              ) : (
                activeApplications.slice(0, 3).map((app: any) => (
                  <Link
                    key={app.id}
                    href="/dashboard/applications"
                    className="block group min-w-0"
                  >
                    <div className="p-3.5 rounded-xl border border-border/75 dark:border-white/[0.07] bg-muted/20 dark:bg-[#131926]/75 hover:border-blue-500/35 flex items-center justify-between gap-3 transition-colors min-w-0">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs sm:text-[13px] font-semibold text-foreground truncate">
                          {app.driveTitle}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {app.company} · Stage: {app.currentStageName || "Applied"}
                        </p>
                      </div>

                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide border whitespace-nowrap shrink-0",
                          getPipelineBadgeClass(app.status)
                        )}
                      >
                        {app.status}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

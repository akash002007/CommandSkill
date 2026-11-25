"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  GitPullRequest,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  MoreVertical,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users2,
  Video,
  XCircle,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { StructuredCandidateModal } from "@/components/recruiter/StructuredCandidateModal";
import {
  formatWorkspaceHeaderDate,
  getApplicationEligibilityMeta,
  getApplicationStatusMeta,
  getDriveStageSteps,
  getInterviewRoundMeta,
} from "@/components/recruiter/recruiter-overview-helpers";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { notifyRecruiterAppsUpdated } from "@/lib/use-recruiter-counts";
import { cn, getTimeAwareGreeting } from "@/lib/utils";
import type {
  CandidateInterviewRecord,
  RecruitmentApplication,
  RecruitmentDrive,
} from "@/types";

export default function RecruiterDashboardHomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [greeting, setGreeting] = useState("Good morning");
  const [headerDate, setHeaderDate] = useState("");

  // Live Server Data States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kpis, setKpis] = useState({
    activeDrivesCount: 0,
    totalApplicationsCount: 0,
    eligibleCandidatesCount: 0,
    shortlistedCandidatesCount: 0,
    interviewsCount: 0,
    selectedCandidatesCount: 0,
  });
  const [activeDrives, setActiveDrives] = useState<RecruitmentDrive[]>([]);
  const [recentApplications, setRecentApplications] = useState<RecruitmentApplication[]>([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState<CandidateInterviewRecord[]>([]);

  // Dropdown & Candidate Modal States
  const [selectedCandidate, setSelectedCandidate] = useState<RecruitmentApplication | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openDriveMenuId, setOpenDriveMenuId] = useState<string | null>(null);
  const [openAppMenuId, setOpenAppMenuId] = useState<string | null>(null);
  const [appMenuPos, setAppMenuPos] = useState<{ top: number; right: number; openUp: boolean } | null>(null);
  const [updatingAppId, setUpdatingAppId] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    setGreeting(getTimeAwareGreeting(now));
    setHeaderDate(formatWorkspaceHeaderDate(now));
    fetchOverviewData();
  }, []);

  // Dismiss open action menus on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!openDriveMenuId && !openAppMenuId) return;
    const handleOutside = () => {
      setOpenDriveMenuId(null);
      setOpenAppMenuId(null);
      setAppMenuPos(null);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleOutside();
      }
    };
    window.addEventListener("click", handleOutside);
    window.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleOutside);
    let scrollListening = false;
    const scrollTimer = window.setTimeout(() => {
      scrollListening = true;
      window.addEventListener("scroll", handleOutside, true);
    }, 120);
    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener("click", handleOutside);
      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleOutside);
      if (scrollListening) {
        window.removeEventListener("scroll", handleOutside, true);
      }
    };
  }, [openDriveMenuId, openAppMenuId]);

  const fetchOverviewData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/recruiter/overview");
      if (res.ok) {
        const data = await res.json();
        if (data.kpis) setKpis(data.kpis);
        if (data.activeDrives) setActiveDrives(data.activeDrives);
        if (data.recentApplications) setRecentApplications(data.recentApplications);
        if (data.upcomingInterviews) setUpcomingInterviews(data.upcomingInterviews);
      } else {
        setError("Unable to load latest recruiter metrics and active drives.");
      }
    } catch (err) {
      console.warn("Failed to fetch recruiter overview:", err);
      setError("Network error connecting to recruiter overview service.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCandidate = (app: RecruitmentApplication) => {
    setOpenAppMenuId(null);
    setSelectedCandidate(app);
    setIsModalOpen(true);
  };

  const handleApplicationQuickStatus = async (
    app: RecruitmentApplication,
    newStatus: "SHORTLISTED" | "REJECTED",
    notes?: string
  ) => {
    setUpdatingAppId(app.id);
    setOpenAppMenuId(null);
    try {
      const res = await fetch(`/api/recruiter/applications/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, notes }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        toastSuccess(
          `${app.studentName} marked as ${newStatus.toLowerCase().replace("_", " ")}.`
        );
        await fetchOverviewData();
        notifyRecruiterAppsUpdated();
      } else {
        toastError(json.error || "Unable to update candidate status.");
      }
    } catch (err) {
      console.error(err);
      toastError("Network error updating candidate status.");
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleCandidateStatusUpdate = async (newStatus: string, notes?: string) => {
    if (!selectedCandidate) return;
    try {
      const res = await fetch(`/api/recruiter/applications/${selectedCandidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, notes }),
      });
      if (res.ok) {
        await fetchOverviewData();
        notifyRecruiterAppsUpdated();
        setIsModalOpen(false);
      } else {
        const json = await res.json().catch(() => ({}));
        toastError(json.error || "Unable to update candidate status.");
      }
    } catch (err) {
      console.error(err);
      toastError("Network error updating candidate status.");
    }
  };

  const handleManualOverride = async (newStatus: string, reason: string) => {
    if (!selectedCandidate) return;
    try {
      const res = await fetch(`/api/recruiter/applications/${selectedCandidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, isOverride: true, overrideReason: reason }),
      });
      if (res.ok) {
        await fetchOverviewData();
        notifyRecruiterAppsUpdated();
        setIsModalOpen(false);
      } else {
        const json = await res.json().catch(() => ({}));
        toastError(json.error || "Unable to apply manual eligibility override.");
      }
    } catch (err) {
      console.error(err);
      toastError("Network error applying manual override.");
    }
  };

  const firstName = user?.name ? user.name.split(" ")[0] : "Recruiter";

  const kpiTiles = [
    {
      label: "Active Drives",
      value: kpis.activeDrivesCount,
      icon: Briefcase,
      href: "/dashboard/recruiter/drives",
      accentClass: "text-blue-500 dark:text-blue-400",
    },
    {
      label: "Applications",
      value: kpis.totalApplicationsCount,
      icon: Users2,
      href: "/dashboard/recruiter/applications",
      accentClass: "text-cyan-500 dark:text-cyan-400",
    },
    {
      label: "Eligible",
      value: kpis.eligibleCandidatesCount,
      icon: ShieldCheck,
      href: "/dashboard/recruiter/drives?stage=screening",
      accentClass: "text-emerald-500 dark:text-emerald-400",
    },
    {
      label: "Shortlisted",
      value: kpis.shortlistedCandidatesCount,
      icon: UserCheck,
      href: "/dashboard/recruiter/drives?stage=selection",
      accentClass: "text-blue-500 dark:text-blue-400",
    },
    {
      label: "Interviews",
      value: kpis.interviewsCount,
      icon: Calendar,
      href: "/dashboard/recruiter/drives?stage=interviews",
      accentClass: "text-cyan-500 dark:text-cyan-400",
    },
    {
      label: "Selected",
      value: kpis.selectedCandidatesCount,
      icon: Award,
      href: "/dashboard/recruiter/drives?stage=results",
      accentClass: "text-emerald-500 dark:text-emerald-400",
    },
  ];

  return (
    <RoleGuard allowedRole="recruiter">
      <div className="space-y-6 pb-4">
        {/* 1. Compact Enterprise Workspace Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            {headerDate && (
              <p className="text-xs font-medium text-muted-foreground">
                {headerDate}
              </p>
            )}
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-foreground leading-tight">
              {greeting},{" "}
              <span className="text-blue-600 dark:text-blue-400">{firstName}!</span>
            </h1>
            <p className="text-[13px] text-muted-foreground max-w-2xl">
              Manage recruitment drives, track applications, conduct assessments, and hire top talent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/dashboard/recruiter/drives/new"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Create Recruitment Drive</span>
            </Link>
            <Link
              href="/dashboard/recruiter/drives?stage=screening"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-card dark:bg-[#111622] hover:bg-muted/60 dark:hover:bg-[#171d2c] border border-border/80 dark:border-white/[0.08] text-foreground text-xs sm:text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span>Screening Workbench</span>
            </Link>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="text-xs sm:text-sm font-medium">{error}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchOverviewData}
              className="gap-1.5 border-rose-500/30 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 h-8 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </Button>
          </div>
        )}

        {/* 2. Single Horizontal Recruitment KPI Row */}
        <section aria-label="Recruitment key metrics">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            {kpiTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.label}
                  href={tile.href}
                  data-testid={`recruiter-kpi-${tile.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className="group rounded-xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] hover:border-blue-500/35 px-3.5 py-3.5 flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-w-0"
                >
                  <div className="w-9 h-9 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0">
                    <Icon className={cn("w-4 h-4", tile.accentClass)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xl sm:text-2xl font-bold text-foreground tracking-tight tabular-nums leading-none">
                      {isLoading ? (
                        <span className="inline-block w-8 h-5 bg-muted animate-pulse rounded" />
                      ) : (
                        tile.value
                      )}
                    </div>
                    <div className="text-xs font-medium text-muted-foreground truncate mt-1.5">
                      {tile.label}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Main Workspace Split: Active Recruitment Drives + Upcoming Interviews */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-5 items-start">
          {/* LEFT PANEL: Active Recruitment Drives */}
          <section
            aria-label="Active Recruitment Drives"
            className="rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 sm:p-5 space-y-4 min-w-0"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                  <Briefcase className="w-4 h-4 text-muted-foreground dark:text-slate-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                    Active Recruitment Drives
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    Ongoing hiring drives and their progress
                  </p>
                </div>
              </div>

              <Link
                href="/dashboard/recruiter/drives"
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap pt-1"
              >
                <span>View All ({activeDrives.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-border/60 dark:border-white/[0.06] bg-muted/20 dark:bg-[#121723]/60 space-y-3 animate-pulse"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="h-4 w-48 bg-muted rounded" />
                      <div className="h-4 w-28 bg-muted rounded" />
                    </div>
                    <div className="h-12 w-full bg-muted rounded-lg" />
                    <div className="h-7 w-full bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : activeDrives.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-border/80 dark:border-white/[0.08] text-center space-y-3">
                <p className="text-xs text-muted-foreground">
                  No active recruitment drives found.
                </p>
                <Link
                  href="/dashboard/recruiter/drives/new"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Recruitment Drive</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {activeDrives.map((drive) => {
                  const stageSteps = getDriveStageSteps(drive);
                  const isMenuOpen = openDriveMenuId === drive.id;

                  return (
                    <article
                      key={drive.id}
                      data-testid={`recruiter-drive-card-${drive.id}`}
                      className="rounded-xl bg-muted/20 dark:bg-[#121723]/80 border border-border/70 dark:border-white/[0.06] p-4 space-y-3.5 min-w-0"
                    >
                      {/* Drive Title & Meta Row */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.07] flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4 text-muted-foreground dark:text-slate-300" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <h3 className="text-sm font-semibold text-foreground leading-snug break-words">
                              {drive.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                              {drive.department && (
                                <span className="px-2 py-0.5 rounded-md bg-muted/60 dark:bg-white/[0.05] border border-border/60 dark:border-white/[0.07] font-medium text-foreground/90">
                                  {drive.department}
                                </span>
                              )}
                              {drive.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>{drive.location}</span>
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1">
                                <Users2 className="w-3 h-3 shrink-0" />
                                <span>{drive.openingsCount} Openings</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                          {drive.salaryStipend && (
                            <span className="text-xs sm:text-[13px] font-semibold text-cyan-600 dark:text-cyan-400 tabular-nums whitespace-nowrap">
                              {drive.salaryStipend}
                            </span>
                          )}

                          <div
                            className="relative"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={`More actions for ${drive.title}`}
                              aria-expanded={isMenuOpen}
                              onClick={() => {
                                setOpenAppMenuId(null);
                                setOpenDriveMenuId(isMenuOpen ? null : drive.id);
                              }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {isMenuOpen && (
                              <div
                                role="menu"
                                className="absolute right-0 mt-1.5 w-44 rounded-xl bg-card dark:bg-[#111520] border border-border dark:border-white/[0.08] shadow-xl p-1.5 z-30 text-xs space-y-0.5"
                              >
                                <Link
                                  href={`/dashboard/recruiter/drives/${drive.id}/screening`}
                                  role="menuitem"
                                  onClick={() => setOpenDriveMenuId(null)}
                                  className="block px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium"
                                >
                                  Screening Workbench
                                </Link>
                                <Link
                                  href={`/dashboard/recruiter/drives/${drive.id}/selection`}
                                  role="menuitem"
                                  onClick={() => setOpenDriveMenuId(null)}
                                  className="block px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium"
                                >
                                  Selection Pipeline
                                </Link>
                                <Link
                                  href={`/dashboard/recruiter/drives/${drive.id}/assessments`}
                                  role="menuitem"
                                  onClick={() => setOpenDriveMenuId(null)}
                                  className="block px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium"
                                >
                                  Assessments
                                </Link>
                                <Link
                                  href={`/dashboard/recruiter/drives/${drive.id}/interviews`}
                                  role="menuitem"
                                  onClick={() => setOpenDriveMenuId(null)}
                                  className="block px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium"
                                >
                                  Drive Interviews
                                </Link>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle Row: Funnel Metrics + Stage Progression */}
                      <div className="grid grid-cols-1 md:grid-cols-[minmax(200px,240px)_minmax(0,1fr)] gap-4 items-center">
                        {/* Funnel Counts */}
                        <div className="grid grid-cols-3 divide-x divide-border/60 dark:divide-white/[0.06] rounded-xl bg-background/70 dark:bg-[#0b0e16] border border-border/60 dark:border-white/[0.05] py-2.5 text-center">
                          <div className="px-2">
                            <div className="text-sm font-bold text-foreground tabular-nums">
                              {drive.applicantsCount}
                            </div>
                            <div className="text-[11px] text-muted-foreground">Applied</div>
                          </div>
                          <div className="px-2">
                            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              {drive.eligibleCount}
                            </div>
                            <div className="text-[11px] text-muted-foreground">Eligible</div>
                          </div>
                          <div className="px-2">
                            <div className="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                              {drive.shortlistedCount}
                            </div>
                            <div className="text-[11px] text-muted-foreground">Shortlisted</div>
                          </div>
                        </div>

                        {/* Stage Progression Stepper */}
                        <div className="min-w-0 px-1">
                          <div className="grid grid-cols-4 items-start">
                            {stageSteps.map((step, idx) => {
                              const prevDone =
                                idx > 0 && stageSteps[idx - 1].state === "completed";
                              const nextDoneOrActive =
                                idx < stageSteps.length - 1 &&
                                stageSteps[idx].state === "completed";

                              return (
                                <div
                                  key={step.key}
                                  className="flex flex-col items-center text-center min-w-0 relative"
                                >
                                  {/* Left Connector */}
                                  {idx > 0 && (
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "absolute top-2.5 right-1/2 left-0 h-[1.5px]",
                                        prevDone || step.state !== "upcoming"
                                          ? "bg-blue-500"
                                          : "bg-border dark:bg-white/[0.12]"
                                      )}
                                    />
                                  )}
                                  {/* Right Connector */}
                                  {idx < stageSteps.length - 1 && (
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "absolute top-2.5 left-1/2 right-0 h-[1.5px]",
                                        nextDoneOrActive
                                          ? "bg-blue-500"
                                          : "bg-border dark:bg-white/[0.12]"
                                      )}
                                    />
                                  )}

                                  {/* Node Circle */}
                                  <span
                                    className={cn(
                                      "relative z-10 w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                                      step.state === "completed"
                                        ? "bg-blue-600 text-white"
                                        : step.state === "current"
                                        ? "bg-card dark:bg-[#0e121b] border-2 border-blue-500 ring-4 ring-blue-500/20"
                                        : "bg-card dark:bg-[#121723] border border-border dark:border-white/[0.2]"
                                    )}
                                  >
                                    {step.state === "completed" ? (
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    ) : step.state === "current" ? (
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                    ) : null}
                                  </span>

                                  <span
                                    className={cn(
                                      "text-[11px] mt-1.5 truncate max-w-full px-0.5",
                                      step.state === "current"
                                        ? "font-semibold text-foreground"
                                        : "font-medium text-muted-foreground"
                                    )}
                                  >
                                    {step.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Footer Actions */}
                      <div className="pt-2.5 border-t border-border/60 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
                        <Link
                          href={`/dashboard/recruiter/drives/${drive.id}/screening`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                        >
                          <span>Screen Candidates</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        <Link
                          href={`/dashboard/recruiter/drives/${drive.id}/results`}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-background/70 dark:bg-[#0b0e16] hover:bg-muted/60 dark:hover:bg-white/[0.05] border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-foreground transition-colors"
                        >
                          <Award className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>Merit &amp; Results</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT PANEL: Upcoming Interviews */}
          <section
            aria-label="Upcoming Interviews"
            className="rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 sm:p-5 space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-muted-foreground dark:text-slate-300" />
                </div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                  Upcoming Interviews
                </h2>
              </div>

              <Link
                href="/dashboard/recruiter/calendar"
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span>View Calendar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="divide-y divide-border/60 dark:divide-white/[0.06]">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="py-3.5 flex items-center justify-between gap-3 animate-pulse">
                    <div className="flex items-center gap-2.5 flex-1">
                      <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-28 bg-muted rounded" />
                        <div className="h-3 w-36 bg-muted rounded" />
                      </div>
                    </div>
                    <div className="h-7 w-20 bg-muted rounded-lg shrink-0" />
                  </div>
                ))}
              </div>
            ) : upcomingInterviews.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-border/80 dark:border-white/[0.08] text-center text-xs text-muted-foreground">
                No upcoming interviews scheduled.
              </div>
            ) : (
              <div className="divide-y divide-border/60 dark:divide-white/[0.06]">
                {upcomingInterviews.slice(0, 4).map((int) => {
                  const roundMeta = getInterviewRoundMeta(int);

                  return (
                    <div
                      key={int.id}
                      data-testid={`recruiter-interview-row-${int.id}`}
                      className="py-3 first:pt-1 last:pb-1 flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-3 min-w-0"
                    >
                      {/* Candidate Avatar + Name + Position */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Avatar
                          src={int.candidateAvatar}
                          name={int.candidateName}
                          alt={int.candidateName}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-foreground truncate">
                            {int.candidateName}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {int.driveTitle || "Candidate"}
                          </div>
                        </div>
                      </div>

                      {/* Time + Round + Action */}
                      <div className="flex items-center justify-between min-[420px]:justify-end gap-3 shrink-0">
                        <div className="flex min-[420px]:flex-col items-center min-[420px]:items-end gap-1.5 min-[420px]:gap-1">
                          <span className="text-xs font-semibold text-foreground tabular-nums whitespace-nowrap">
                            {int.time}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap",
                              roundMeta.tone === "critical"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25"
                                : roundMeta.tone === "technical"
                                ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/25"
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25"
                            )}
                          >
                            {roundMeta.label}
                          </span>
                        </div>

                        {int.meetingLink ? (
                          <a
                            href={int.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-background/70 dark:bg-[#141925] hover:bg-muted/70 dark:hover:bg-[#1a2132] border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-foreground transition-colors shrink-0 whitespace-nowrap"
                          >
                            <Video className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span>Join Meet</span>
                          </a>
                        ) : (
                          <span className="inline-flex items-center h-8 px-2.5 rounded-lg bg-muted/40 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] text-[11px] font-medium text-muted-foreground shrink-0">
                            Scheduled
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* 4. Bottom Full-Width Section: Recent Candidate Applications */}
        <section
          aria-label="Recent Candidate Applications"
          className="rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 sm:p-5 space-y-4 min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0">
                <GitPullRequest className="w-4 h-4 text-muted-foreground dark:text-slate-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                  Recent Candidate Applications
                </h2>
                <p className="text-xs text-muted-foreground truncate">
                  Latest applications with eligibility and stage details
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/recruiter/applications"
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <span>View Full Pipeline ({kpis.totalApplicationsCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Desktop Structured Data Table (lg+) */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border/70 dark:border-white/[0.07] text-[11px] font-medium text-muted-foreground">
                  <th className="py-2.5 pr-3 font-medium">Candidate</th>
                  <th className="py-2.5 px-2.5 font-medium">Drive / Position</th>
                  <th className="py-2.5 px-2.5 font-medium">Eligibility</th>
                  <th className="py-2.5 px-2.5 font-medium">Stage</th>
                  <th className="py-2.5 px-2.5 font-medium">Status</th>
                  <th className="py-2.5 pl-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 dark:divide-white/[0.06]">
                {isLoading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-muted shrink-0" />
                          <div className="space-y-1.5">
                            <div className="w-24 h-3.5 bg-muted rounded" />
                            <div className="w-36 h-3 bg-muted rounded" />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3"><div className="w-32 h-3.5 bg-muted rounded" /></td>
                      <td className="py-3.5 px-3"><div className="w-20 h-5 bg-muted rounded-full" /></td>
                      <td className="py-3.5 px-3"><div className="w-24 h-3.5 bg-muted rounded" /></td>
                      <td className="py-3.5 px-3"><div className="w-20 h-5 bg-muted rounded-full" /></td>
                      <td className="py-3.5 pl-3 text-right"><div className="w-24 h-7 bg-muted rounded-lg ml-auto" /></td>
                    </tr>
                  ))
                ) : recentApplications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                      No candidate applications received yet.
                    </td>
                  </tr>
                ) : (
                  recentApplications.map((app) => {
                    const eligibilityMeta = getApplicationEligibilityMeta(app);
                    const statusMeta = getApplicationStatusMeta(app);
                    const isMenuOpen = openAppMenuId === app.id;
                    const isUpdating = updatingAppId === app.id;

                    return (
                      <tr
                        key={app.id}
                        data-testid={`recruiter-app-row-${app.id}`}
                        className="hover:bg-muted/30 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5 min-w-0 max-w-[180px] xl:max-w-[210px]">
                            <Avatar
                              src={app.studentAvatar}
                              name={app.studentName}
                              alt={app.studentName}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[13px] font-semibold text-foreground truncate">
                                {app.studentName}
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {app.degree}
                                {app.university ? ` • ${app.university}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2.5">
                          <span className="text-[13px] font-medium text-foreground/90 truncate block max-w-[140px] xl:max-w-[175px]">
                            {app.driveTitle}
                          </span>
                        </td>

                        <td className="py-3 px-2.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
                              eligibilityMeta.tone === "positive"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                                : eligibilityMeta.tone === "warning"
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                : eligibilityMeta.tone === "failed"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25"
                                : "bg-muted/60 text-muted-foreground border-border/60"
                            )}
                          >
                            {eligibilityMeta.tone === "positive" ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : eligibilityMeta.tone === "failed" ? (
                              <XCircle className="w-3 h-3 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            )}
                            <span>{eligibilityMeta.label}</span>
                          </span>
                        </td>

                        <td className="py-3 px-2.5">
                          <span className="text-[13px] font-medium text-foreground/90 truncate block max-w-[120px] xl:max-w-[145px]">
                            {app.currentStageName}
                          </span>
                        </td>

                        <td className="py-3 px-2.5">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border whitespace-nowrap",
                              statusMeta.tone === "failed"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25"
                                : statusMeta.tone === "positive" || statusMeta.tone === "active"
                                ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25"
                                : "bg-muted/60 text-muted-foreground border-border/60"
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </td>

                        <td className="py-3 pl-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenCandidate(app)}
                              className="h-8 px-3 rounded-lg bg-background/70 dark:bg-[#141925] hover:bg-muted/70 dark:hover:bg-[#1a2132] border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-foreground transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Inspect Profile
                            </button>

                            <div
                              className="relative"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={isUpdating}
                                aria-label={`More actions for ${app.studentName}`}
                                aria-expanded={isMenuOpen}
                                onClick={(e) => {
                                  setOpenDriveMenuId(null);
                                  if (isMenuOpen) {
                                    setOpenAppMenuId(null);
                                    setAppMenuPos(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const spaceBelow = window.innerHeight - rect.bottom;
                                  const openUp = spaceBelow < 220;
                                  setAppMenuPos({
                                    top: openUp ? rect.top - 6 : rect.bottom + 6,
                                    right: Math.max(12, window.innerWidth - rect.right),
                                    openUp,
                                  });
                                  setOpenAppMenuId(app.id);
                                }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              {isMenuOpen && appMenuPos && (
                                <div
                                  role="menu"
                                  style={{
                                    top: `${appMenuPos.top}px`,
                                    right: `${appMenuPos.right}px`,
                                  }}
                                  className={cn(
                                    "fixed w-48 rounded-xl bg-card dark:bg-[#111520] border border-border dark:border-white/[0.08] shadow-2xl p-1.5 z-50 text-xs text-left space-y-0.5",
                                    appMenuPos.openUp && "-translate-y-full"
                                  )}
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleOpenCandidate(app)}
                                    className="w-full text-left px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium cursor-pointer"
                                  >
                                    Inspect Full Profile
                                  </button>
                                  <Link
                                    href={`/dashboard/recruiter/drives/${app.driveId}/screening`}
                                    role="menuitem"
                                    onClick={() => setOpenAppMenuId(null)}
                                    className="block px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium"
                                  >
                                    Open Drive Screening
                                  </Link>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenAppMenuId(null);
                                      router.push("/dashboard/recruiter/messages");
                                    }}
                                    className="w-full text-left px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.05] font-medium flex items-center gap-2 cursor-pointer"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                                    <span>Message Candidate</span>
                                  </button>
                                  {app.status !== "SHORTLISTED" && app.status !== "SELECTED" && (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() =>
                                        handleApplicationQuickStatus(app, "SHORTLISTED")
                                      }
                                      className="w-full text-left px-2.5 py-2 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-medium cursor-pointer"
                                    >
                                      Shortlist Candidate
                                    </button>
                                  )}
                                  {app.status !== "REJECTED" && (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() =>
                                        handleApplicationQuickStatus(app, "REJECTED")
                                      }
                                      className="w-full text-left px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-medium cursor-pointer"
                                    >
                                      Reject Application
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Responsive Candidate Cards (< lg) */}
          <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
            {isLoading ? (
              [1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl border border-border/60 dark:border-white/[0.06] bg-muted/20 space-y-3 animate-pulse"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-muted" />
                    <div className="space-y-1 flex-1">
                      <div className="h-3.5 w-28 bg-muted rounded" />
                      <div className="h-3 w-40 bg-muted rounded" />
                    </div>
                  </div>
                  <div className="h-8 w-full bg-muted rounded-lg" />
                </div>
              ))
            ) : recentApplications.length === 0 ? (
              <div className="md:col-span-2 py-6 text-center text-xs text-muted-foreground">
                No candidate applications received yet.
              </div>
            ) : (
              recentApplications.map((app) => {
                const eligibilityMeta = getApplicationEligibilityMeta(app);
                const statusMeta = getApplicationStatusMeta(app);

                return (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl bg-muted/20 dark:bg-[#121723]/80 border border-border/70 dark:border-white/[0.06] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          src={app.studentAvatar}
                          name={app.studentName}
                          alt={app.studentName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-foreground truncate">
                            {app.studentName}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {app.degree}
                            {app.university ? ` • ${app.university}` : ""}
                          </div>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border shrink-0",
                          statusMeta.tone === "failed"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25"
                            : statusMeta.tone === "positive" || statusMeta.tone === "active"
                            ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25"
                            : "bg-muted/60 text-muted-foreground border-border/60"
                        )}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-border/60 dark:border-white/[0.06]">
                      <div className="min-w-0">
                        <span className="text-muted-foreground block">Position</span>
                        <span className="font-medium text-foreground truncate block">
                          {app.driveTitle}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-muted-foreground block">Stage</span>
                        <span className="font-medium text-foreground truncate block">
                          {app.currentStageName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                          eligibilityMeta.tone === "positive"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            : eligibilityMeta.tone === "warning"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
                            : eligibilityMeta.tone === "failed"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25"
                            : "bg-muted/60 text-muted-foreground border-border/60"
                        )}
                      >
                        {eligibilityMeta.label}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleOpenCandidate(app)}
                        className="h-8 px-3 rounded-lg bg-background/70 dark:bg-[#141925] hover:bg-muted/70 border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-foreground transition-colors cursor-pointer"
                      >
                        Inspect Profile
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Candidate Profile / Eligibility Inspection Modal */}
        <StructuredCandidateModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          application={selectedCandidate}
          onStatusChange={handleCandidateStatusUpdate}
          onManualOverride={handleManualOverride}
          onMessage={() => {
            setIsModalOpen(false);
            router.push("/dashboard/recruiter/messages");
          }}
        />
      </div>
    </RoleGuard>
  );
}

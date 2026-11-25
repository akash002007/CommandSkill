"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { CompanyLogo } from "@/components/shared/CompanyLogo";
import { canApplyForInternship, isStudentVerified } from "@/lib/student-access-policy";
import { shouldShowDashboardProfileStrengthCard } from "@/lib/profile-strength";
import { useProfileStrength } from "@/lib/use-profile-strength";
import { cn, getTimeAwareGreeting } from "@/lib/utils";
import type { Internship } from "@/types";

export interface StudentOverviewKpis {
  activeApplicationsCount: number;
  upcomingAssessmentsCount: number;
  upcomingInterviewsCount: number;
  selectedCount: number;
  openDrivesCount: number;
}

export interface MobileStudentDashboardProps {
  kpis: StudentOverviewKpis;
  overviewApplications: any[];
  isOverviewLoading: boolean;
  overviewError: string | null;
  onRetryOverview: () => void;
}

interface NormalizedRecommendation {
  id: string;
  title: string;
  company: string;
  companyLogo?: string;
  workMode: string;
  location: string;
  matchPercentage: number;
  matchReason: string;
  skills: string[];
  stipend: string;
  duration: string;
  deadline: string;
  hasApplied: boolean;
  raw?: Internship;
}

interface PipelineDisplayItem {
  id: string;
  company: string;
  roleTitle: string;
  latestStage: string;
  statusLabel: string;
  tone: "positive" | "accent" | "neutral";
  href: string;
}

function formatShortDeadline(deadlineStr: string): string {
  if (!deadlineStr) return "Open";
  const parsed = new Date(deadlineStr);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }
  return deadlineStr;
}

function mapPipelineStatus(
  rawStatus: string,
  stageType?: string
): { label: string; tone: "positive" | "accent" | "neutral" } {
  const s = (rawStatus || "").toUpperCase();
  if (s === "SELECTED") {
    return { label: "Selected", tone: "positive" };
  }
  if (s === "INTERVIEW" || (s === "IN_SELECTION" && (stageType || "").toUpperCase() === "INTERVIEW") || s === "IN_SELECTION") {
    return { label: "Interview", tone: "accent" };
  }
  if (s === "SHORTLISTED") {
    return { label: "Shortlisted", tone: "accent" };
  }
  if (s === "UNDER_REVIEW") {
    return { label: "Under Review", tone: "neutral" };
  }
  if (s === "ELIGIBLE" || s === "ELIGIBILITY_CONFIRMED") {
    return { label: "Eligible", tone: "accent" };
  }
  if (s === "SUBMITTED" || s === "APPLIED") {
    return { label: "Applied", tone: "neutral" };
  }
  if (s === "REJECTED" || s === "ELIGIBILITY_FAILED") {
    return { label: "Closed", tone: "neutral" };
  }
  return {
    label: rawStatus
      ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase().replace(/_/g, " ")
      : "In Progress",
    tone: "neutral",
  };
}

export function MobileStudentDashboard({
  kpis,
  overviewApplications,
  isOverviewLoading,
  overviewError,
  onRetryOverview,
}: MobileStudentDashboardProps) {
  const { user } = useAuth();
  const {
    internships: contextInternships,
    applications: contextApplications,
    applyToInternship,
    hasAppliedToInternship,
  } = useData();
  const { error: showError } = useToast();

  const {
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
    student,
  } = useProfileStrength();

  const canApply = canApplyForInternship(user);
  const isVerified = isStudentVerified(student ?? user);
  const showProfileCompletion = shouldShowDashboardProfileStrengthCard({
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
  });

  const [greeting, setGreeting] = useState("Good morning");
  const [apiInternships, setApiInternships] = useState<any[] | null>(null);
  const [isInternshipsLoading, setIsInternshipsLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [optimisticAppliedIds, setOptimisticAppliedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setGreeting(getTimeAwareGreeting(new Date()));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadRecommendedInternships() {
      setIsInternshipsLoading(true);
      try {
        const res = await fetch("/api/internships", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data)) {
            setApiInternships(data);
          }
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          // Graceful fallback to DataContext internships handled below
        }
      } finally {
        if (active) {
          setIsInternshipsLoading(false);
        }
      }
    }

    loadRecommendedInternships();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : "there";

  const normalizedInternships = useMemo<NormalizedRecommendation[]>(() => {
    const source = apiInternships && apiInternships.length > 0 ? apiInternships : contextInternships;
    if (!Array.isArray(source) || source.length === 0) return [];

    return source
      .map((item: any): NormalizedRecommendation => {
        const skills: string[] = Array.isArray(item.skills)
          ? item.skills
          : Array.isArray(item.requiredSkills)
          ? item.requiredSkills
          : [];
        const matchPct = Number(item.match_percentage ?? item.matchPercentage ?? 80);
        const workMode = item.format || item.workType || "Remote";
        const stipend = item.pay || item.stipend || "Competitive";
        const reason =
          item.match_reason ||
          item.matchReasons?.projectSynergy ||
          item.matchReasons?.academicMatch ||
          "Strong alignment with your skills and academic track.";
        const applied =
          Boolean(item.hasApplied) ||
          optimisticAppliedIds.has(item.id) ||
          hasAppliedToInternship(item.id);

        return {
          id: item.id,
          title: item.title,
          company: item.company,
          companyLogo: item.companyLogo || item.company_logo,
          workMode,
          location: item.location || workMode,
          matchPercentage: Number.isFinite(matchPct) ? Math.round(matchPct) : 80,
          matchReason: reason,
          skills,
          stipend,
          duration: item.duration || "12 Weeks",
          deadline: formatShortDeadline(item.deadline),
          hasApplied: applied,
          raw: item,
        };
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);
  }, [apiInternships, contextInternships, optimisticAppliedIds, hasAppliedToInternship]);

  const topRecommendation = useMemo<NormalizedRecommendation | null>(() => {
    if (normalizedInternships.length === 0) return null;
    const unappliedTop = normalizedInternships.find((item) => !item.hasApplied);
    return unappliedTop || normalizedInternships[0];
  }, [normalizedInternships]);

  const matchingCount = useMemo(() => {
    const highMatches = normalizedInternships.filter((i) => i.matchPercentage >= 80).length;
    if (highMatches > 0) return highMatches;
    if (normalizedInternships.length > 0) return normalizedInternships.length;
    return kpis.openDrivesCount || 0;
  }, [normalizedInternships, kpis.openDrivesCount]);

  const pipelineItems = useMemo<PipelineDisplayItem[]>(() => {
    const combined: PipelineDisplayItem[] = [];
    const seenKeys = new Set<string>();

    // Student fast-track & active applications from DataContext (includes newly Quick-Applied roles)
    if (Array.isArray(contextApplications)) {
      for (const app of contextApplications) {
        const key = `${(app.company || "").toLowerCase()}::${(app.role || "").toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const mapped = mapPipelineStatus(app.status);
        combined.push({
          id: app.id,
          company: app.company,
          roleTitle: app.role,
          latestStage: app.nextStep || app.interviewDate || `Applied ${app.appliedDate}`,
          statusLabel: mapped.label,
          tone: mapped.tone,
          href: "/dashboard/applications",
        });
      }
    }

    // Recruitment store applications from /api/student/overview
    if (Array.isArray(overviewApplications)) {
      for (const app of overviewApplications) {
        const key = `${(app.company || "").toLowerCase()}::${(app.driveTitle || "").toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const mapped = mapPipelineStatus(app.status, app.currentStageType);
        combined.push({
          id: app.id,
          company: app.company,
          roleTitle: app.driveTitle,
          latestStage: app.currentStageName || "Screening & Review",
          statusLabel: mapped.label,
          tone: mapped.tone,
          href: "/dashboard/applications",
        });
      }
    }

    // Prioritize Interview and Selected items near the top while preserving newly added items first
    return combined;
  }, [contextApplications, overviewApplications]);

  const handleQuickApply = async (rec: NormalizedRecommendation) => {
    if (!canApply || rec.hasApplied || applyingId) return;

    setApplyingId(rec.id);
    try {
      const res = await fetch(`/api/internships/${encodeURIComponent(rec.id)}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: "" }),
      });

      if (!res.ok) {
        throw new Error("Quick apply failed");
      }

      setOptimisticAppliedIds((prev) => {
        const next = new Set(prev);
        next.add(rec.id);
        return next;
      });
      setApiInternships((prev) =>
        prev
          ? prev.map((item) =>
              item.id === rec.id ? { ...item, hasApplied: true } : item
            )
          : prev
      );

      if (!hasAppliedToInternship(rec.id)) {
        const contextMatch =
          contextInternships.find((i) => i.id === rec.id) ||
          ({
            id: rec.id,
            title: rec.title,
            company: rec.company,
            companyLogo: rec.companyLogo || "",
            companyDescription: "",
            location: rec.location,
            workType:
              rec.workMode === "Hybrid" || rec.workMode === "Onsite"
                ? rec.workMode
                : "Remote",
            stipend: rec.stipend,
            duration: rec.duration,
            deadline: rec.deadline,
            postedDate: "Recent",
            department: "Engineering",
            requiredSkills: rec.skills,
            matchPercentage: rec.matchPercentage,
            matchReasons: {
              matchingSkills: rec.skills.slice(0, 3),
              academicMatch: "",
              projectSynergy: rec.matchReason,
            },
            description: rec.matchReason,
            responsibilities: [],
            requirements: [],
            perks: [],
            applicantsCount: 0,
            featured: true,
          } satisfies Internship);

        applyToInternship(contextMatch);
      }
    } catch {
      showError("Unable to submit application right now. Please try again.");
    } finally {
      setApplyingId(null);
    }
  };

  const interviewCount = kpis.upcomingInterviewsCount;

  return (
    <div className="space-y-4 min-w-0">
      {/* 1. Dashboard Introduction */}
      <section aria-label="Dashboard overview" className="space-y-1.5 pt-0.5 min-w-0">
        <div className="inline-flex items-center gap-2 text-[11px] font-medium tracking-wider uppercase text-emerald-600 dark:text-emerald-400">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>Live Workspace</span>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-foreground leading-snug">
          {greeting}, {firstName}!
        </h1>

        {isOverviewLoading && isInternshipsLoading ? (
          <div className="h-4 w-56 rounded bg-muted/60 animate-pulse" />
        ) : (
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            {interviewCount > 0 ? (
              <>
                You have{" "}
                <span className="text-foreground font-medium tabular-nums">
                  {interviewCount} upcoming interview {interviewCount === 1 ? "round" : "rounds"}
                </span>{" "}
                and{" "}
                <span className="text-foreground font-medium tabular-nums">
                  {matchingCount} matching {matchingCount === 1 ? "internship" : "internships"}
                </span>
                .
              </>
            ) : (
              <>
                You have{" "}
                <span className="text-foreground font-medium tabular-nums">
                  {matchingCount} matching {matchingCount === 1 ? "internship" : "internships"}
                </span>{" "}
                ready to review today.
              </>
            )}
          </p>
        )}
      </section>

      {/* Error Recovery Banner if overview failed */}
      {overviewError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-rose-500/25 bg-rose-500/5 flex items-center justify-between gap-3 text-xs"
        >
          <p className="text-muted-foreground min-w-0 flex-1">{overviewError}</p>
          <button
            type="button"
            onClick={onRetryOverview}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-border text-foreground font-medium shrink-0 hover:bg-muted/60 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* 2. Profile Completion (hidden completely when >= 90%) */}
      {showProfileCompletion && (
        isStrengthLoading ? (
          <div
            aria-label="Loading profile completion"
            className="p-3.5 rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] space-y-2.5 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 rounded bg-muted" />
              <div className="h-3.5 w-8 rounded bg-muted" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted" />
            <div className="h-3 w-44 rounded bg-muted" />
          </div>
        ) : (
          profileStrength !== null && (
            <Link
              href="/dashboard/profile"
              data-testid="mobile-profile-completion-card"
              className="block p-3.5 rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] hover:border-blue-500/40 active:bg-muted/40 transition-colors space-y-2.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Profile Complete
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {profileStrength}%
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-muted dark:bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${profileStrength}%` }}
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck
                  className={cn(
                    "w-3.5 h-3.5 shrink-0",
                    isVerified ? "text-emerald-500" : "text-muted-foreground"
                  )}
                />
                <span className="truncate">
                  {isVerified
                    ? "Verified student · Complete profile to boost visibility"
                    : "Complete your profile to improve recruiter visibility"}
                </span>
              </div>
            </Link>
          )
        )
      )}

      {/* 3. Recommended Internship */}
      <section aria-label="Recommended internship" className="space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recommended Internship
          </h2>
          <Link
            href="/dashboard/internships"
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 py-2 -my-2 min-h-[44px] whitespace-nowrap shrink-0"
          >
            Browse all
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isInternshipsLoading && !topRecommendation ? (
          <div className="p-4 rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] space-y-3 animate-pulse">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-muted shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-24 rounded bg-muted" />
                  <div className="h-3 w-16 rounded bg-muted/70" />
                </div>
              </div>
              <div className="h-5 w-20 rounded-full bg-muted shrink-0" />
            </div>
            <div className="h-5 w-4/5 rounded bg-muted" />
            <div className="h-8 w-full rounded bg-muted/60" />
            <div className="flex gap-1.5">
              <div className="h-5 w-14 rounded bg-muted" />
              <div className="h-5 w-16 rounded bg-muted" />
              <div className="h-5 w-14 rounded bg-muted" />
            </div>
            <div className="pt-3 border-t border-border/50 flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-muted" />
              <div className="h-11 w-28 rounded-xl bg-muted" />
            </div>
          </div>
        ) : !topRecommendation ? (
          <div className="p-5 rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] text-center space-y-2.5">
            <Briefcase className="w-6 h-6 text-muted-foreground mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No recommendations available right now
              </p>
              <p className="text-xs text-muted-foreground">
                Explore open internships to discover roles matching your skills.
              </p>
            </div>
            <Link
              href="/dashboard/internships"
              className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
            >
              Explore Internships
            </Link>
          </div>
        ) : (
          <article
            data-testid="mobile-recommended-internship-card"
            className="p-4 rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] space-y-3 min-w-0"
          >
            {/* Row 1: Company Logo + Company & Work Mode + Green Match Percentage */}
            <div className="flex items-center justify-between gap-2.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-lg bg-muted dark:bg-white/[0.05] border border-border/60 dark:border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden">
                  <CompanyLogo
                    src={topRecommendation.companyLogo}
                    company={topRecommendation.company}
                    fallbackMode="initials"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate">
                    {topRecommendation.company}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {topRecommendation.workMode}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0">
                {topRecommendation.matchPercentage}% Match
              </span>
            </div>

            {/* Row 2: Internship Title (full card width so never cramped on 320px) */}
            <h3 className="text-[15px] font-semibold text-foreground leading-snug line-clamp-2 break-words">
              {topRecommendation.title}
            </h3>

            {/* Row 3: Short Recommendation Explanation */}
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 break-words">
              {topRecommendation.matchReason}
            </p>

            {/* Row 4: Skills Tags */}
            {topRecommendation.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {topRecommendation.skills.slice(0, 4).map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-md bg-muted/70 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.07] text-[11px] font-medium text-foreground/85 dark:text-zinc-300"
                  >
                    {skill}
                  </span>
                ))}
                {topRecommendation.skills.length > 4 && (
                  <span className="px-2 py-0.5 rounded-md bg-muted/50 dark:bg-white/[0.03] text-[11px] text-muted-foreground tabular-nums">
                    +{topRecommendation.skills.length - 4}
                  </span>
                )}
              </div>
            )}

            {/* Row 5: Stipend, Deadline & Quick Apply Action */}
            <div className="pt-3 border-t border-border/60 dark:border-white/[0.07] flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs min-w-0">
                <span className="font-semibold text-foreground tabular-nums">
                  {topRecommendation.stipend}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground text-[11px] whitespace-nowrap">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>Due {topRecommendation.deadline}</span>
                </span>
              </div>

              {topRecommendation.hasApplied ? (
                <button
                  type="button"
                  disabled
                  className="w-full min-[380px]:w-auto min-h-[44px] px-4 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-default"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Applied</span>
                </button>
              ) : !canApply ? (
                <Link
                  href="/onboarding?step=verification"
                  className="w-full min-[380px]:w-auto min-h-[44px] px-4 rounded-xl bg-muted dark:bg-white/[0.06] border border-border dark:border-white/[0.1] text-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-muted/80 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Verify to Apply</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={applyingId === topRecommendation.id}
                  onClick={() => handleQuickApply(topRecommendation)}
                  className="w-full min-[380px]:w-auto min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  <span>
                    {applyingId === topRecommendation.id ? "Applying..." : "Quick Apply"}
                  </span>
                  {applyingId !== topRecommendation.id && (
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  )}
                </button>
              )}
            </div>
          </article>
        )}
      </section>

      {/* 4. Active Application Pipeline */}
      <section aria-label="Active application pipeline" className="space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate">
              Active Pipeline
            </h2>
            <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-muted dark:bg-white/[0.06] text-[11px] font-semibold tabular-nums text-foreground shrink-0">
              {pipelineItems.length}
            </span>
          </div>

          <Link
            href="/dashboard/applications"
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 py-2 -my-2 min-h-[44px] whitespace-nowrap shrink-0"
          >
            Full pipeline
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div
          data-testid="mobile-active-pipeline"
          className="rounded-xl bg-card dark:bg-[#111319] border border-border dark:border-white/[0.08] overflow-hidden"
        >
          {/* Brief explanation */}
          <div className="px-4 py-2.5 border-b border-border/60 dark:border-white/[0.07]">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Live stage progress across your submitted applications, assessments, and interviews.
            </p>
          </div>

          {isOverviewLoading && pipelineItems.length === 0 ? (
            <div className="divide-y divide-border/60 dark:divide-white/[0.07] animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 w-20 rounded bg-muted" />
                    <div className="h-4 w-44 rounded bg-muted" />
                    <div className="h-3 w-36 rounded bg-muted/70" />
                  </div>
                  <div className="h-6 w-16 rounded-full bg-muted shrink-0" />
                </div>
              ))}
            </div>
          ) : pipelineItems.length === 0 ? (
            <div className="px-4 py-6 text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                No active applications tracked yet.
              </p>
              <Link
                href="/dashboard/internships"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Find matching internships →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border/60 dark:divide-white/[0.07]">
              {pipelineItems.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-start justify-between gap-3 px-4 py-3.5 hover:bg-muted/40 dark:hover:bg-white/[0.02] active:bg-muted/60 transition-colors min-h-[44px] min-w-0"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-medium text-muted-foreground truncate">
                      {item.company}
                    </p>
                    <p className="text-sm font-medium text-foreground leading-snug line-clamp-1 break-words">
                      {item.roleTitle}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-1 break-words">
                      {item.latestStage}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 mt-0.5",
                      item.tone === "positive" &&
                        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
                      item.tone === "accent" &&
                        "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
                      item.tone === "neutral" &&
                        "bg-muted/80 dark:bg-white/[0.05] text-muted-foreground border-border/60 dark:border-white/[0.08]"
                    )}
                  >
                    {item.statusLabel}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

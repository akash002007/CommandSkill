"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Clock3,
  FileText,
  Flag,
  GitPullRequest,
  Layers,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { RiskIndicator, SkeletonLoader, StatusBadge } from "@/components/admin/common";
import {
  classifyAuditSeverity,
  formatAdminHeaderDate,
  formatAuditActionLabel,
  formatAuditTimestamp,
  getSystemHealthSummary,
  selectPendingVerificationSpotlight,
  selectRecentAuditEvents,
} from "@/components/admin/admin-overview-helpers";
import { cn } from "@/lib/utils";
import type {
  AdminOverviewMetrics,
  AuditLogEntry,
  VerificationRequest,
} from "@/types";

const QUICK_ACTION_GROUPS = [
  {
    group: "Directory",
    items: [
      { label: "User Directory", href: "/admin/users", icon: Users },
      { label: "Company Registry", href: "/admin/companies", icon: Building2 },
      { label: "Recruiters", href: "/admin/recruiters", icon: Briefcase },
    ],
  },
  {
    group: "Institutions",
    items: [
      { label: "Colleges", href: "/admin/colleges", icon: Building2 },
      { label: "Approvals", href: "/admin/college-approvals", icon: ShieldCheck },
    ],
  },
  {
    group: "Pipeline & Governance",
    items: [
      { label: "Recruitment Drives", href: "/admin/internships", icon: Layers },
      { label: "Applications", href: "/admin/applications", icon: GitPullRequest },
      { label: "Audit Trail", href: "/admin/audit-logs", icon: FileText },
    ],
  },
] as const;

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [allVerifications, setAllVerifications] = useState<VerificationRequest[]>([]);
  const [recentAudits, setRecentAudits] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [headerDate, setHeaderDate] = useState("");

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [mRes, vRes, aRes] = await Promise.allSettled([
        fetch("/api/admin/metrics"),
        fetch("/api/admin/verification?sort=Newest"),
        fetch("/api/admin/audit-logs"),
      ]);

      const errors: string[] = [];

      if (mRes.status === "fulfilled" && mRes.value.ok) {
        const mData = await mRes.value.json();
        if (mData.metrics) setMetrics(mData.metrics);
      } else {
        errors.push("metrics");
      }

      if (vRes.status === "fulfilled" && vRes.value.ok) {
        const vData = await vRes.value.json();
        if (Array.isArray(vData.requests)) setAllVerifications(vData.requests);
      } else {
        errors.push("verification spotlight");
      }

      if (aRes.status === "fulfilled" && aRes.value.ok) {
        const aData = await aRes.value.json();
        if (Array.isArray(aData.logs)) {
          setRecentAudits(selectRecentAuditEvents(aData.logs, 3));
        }
      } else {
        errors.push("audit logs");
      }

      if (errors.length > 0) {
        setError(`Unable to load some admin telemetry: ${errors.join(", ")}.`);
      }
    } catch (err) {
      console.warn("Failed to load admin overview:", err);
      setError("Network error connecting to platform administration services.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setHeaderDate(formatAdminHeaderDate(new Date()));
    fetchOverview();
  }, [fetchOverview]);

  const spotlightItems = useMemo(
    () => selectPendingVerificationSpotlight(allVerifications, new Date(), 5),
    [allVerifications]
  );

  const systemHealth = useMemo(
    () => getSystemHealthSummary(metrics, error),
    [metrics, error]
  );

  const totalUsersValue = metrics ? metrics.totalUsers ?? metrics.totalStudents : 0;
  const pendingVerificationValue = metrics?.pendingVerification ?? 0;
  const activeDrivesValue = metrics?.activeDrives ?? 0;
  const flaggedReportsValue = metrics?.pendingReports ?? 0;

  const verifiedCount = metrics?.verifiedStudents ?? 0;
  const awaitingInfoCount = metrics?.awaitingInformation ?? 0;
  const rejectedCount = metrics?.rejectedApplications ?? 0;
  const totalVerificationRecords =
    verifiedCount + pendingVerificationValue + awaitingInfoCount + rejectedCount;

  const essentialKpis = [
    {
      id: "total-users",
      label: "Total Users",
      value: totalUsersValue,
      description: "Students, recruiters & admins",
      icon: Users,
      href: "/admin/users",
      accentClass: "text-blue-500 dark:text-blue-400",
      status: null as null | { label: string; tone: "positive" | "warning" | "critical" },
    },
    {
      id: "pending-verification",
      label: "Pending Verification",
      value: pendingVerificationValue,
      description: "Awaiting admin decision",
      icon: Clock3,
      href: "/admin/verification",
      accentClass: "text-amber-500 dark:text-amber-400",
      status:
        pendingVerificationValue > 0
          ? { label: "Action Required", tone: "warning" as const }
          : { label: "Queue Clear", tone: "positive" as const },
    },
    {
      id: "active-drives",
      label: "Active Recruitment Drives",
      value: activeDrivesValue,
      description: "Live hiring funnels",
      icon: Layers,
      href: "/admin/internships",
      accentClass: "text-blue-500 dark:text-blue-400",
      status: null,
    },
    {
      id: "flagged-reports",
      label: "Flagged Reports",
      value: flaggedReportsValue,
      description: "Trust & Safety queue",
      icon: Flag,
      href: "/admin/trust-safety/reports",
      accentClass:
        flaggedReportsValue > 0
          ? "text-rose-500 dark:text-rose-400"
          : "text-emerald-500 dark:text-emerald-400",
      status:
        flaggedReportsValue > 0
          ? { label: "Review Needed", tone: "critical" as const }
          : { label: "All Clear", tone: "positive" as const },
    },
  ];

  return (
    <div className="space-y-5 pb-4">
      {/* 1. Compact Functional Operations Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {headerDate && (
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                {headerDate}
              </span>
            )}
            <span
              data-testid="admin-system-health"
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border max-w-full",
                systemHealth.tone === "degraded"
                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                  : systemHealth.tone === "warning"
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
              )}
              title={systemHealth.detail}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "w-1.5 h-1.5 rounded-full shrink-0",
                  systemHealth.tone === "degraded"
                    ? "bg-rose-500"
                    : systemHealth.tone === "warning"
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                )}
              />
              <span className="leading-snug">System Health: {systemHealth.label}</span>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-foreground leading-tight">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-[13px] text-muted-foreground max-w-2xl leading-relaxed">
            Monitor platform health, pending verifications, institutional networks, and compliance activity.
          </p>
        </div>

        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
          <Link
            href="/admin/verification"
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 sm:px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-[13px] font-semibold transition-colors w-full sm:w-auto whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Verification Queue ({pendingVerificationValue})</span>
          </Link>
          <button
            type="button"
            onClick={fetchOverview}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 sm:px-4 rounded-xl bg-card dark:bg-[#111622] hover:bg-muted/60 dark:hover:bg-[#171d2c] border border-border/80 dark:border-white/[0.08] text-foreground text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-60 w-full sm:w-auto whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <RefreshCw className={cn("w-3.5 h-3.5 text-muted-foreground shrink-0", isLoading && "animate-spin")} />
            <span>Refresh Data</span>
          </button>
        </div>
      </header>

      {/* Error State Banner */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-medium">{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchOverview}
            className="gap-1.5 border-rose-500/30 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 h-8 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* 2. Essential KPI Section (Strictly 4 Primary Metrics) */}
      <section aria-label="Essential platform metrics">
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          {essentialKpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.id}
                href={kpi.href}
                data-testid={`admin-kpi-${kpi.id}`}
                className="group h-full rounded-xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] hover:border-blue-500/40 p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0">
                    <Icon className={cn("w-4 h-4", kpi.accentClass)} />
                  </div>
                  {kpi.status && (
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap shrink-0",
                        kpi.status.tone === "critical"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                          : kpi.status.tone === "warning"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      )}
                    >
                      {kpi.status.label}
                    </span>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="text-2xl sm:text-[28px] font-bold tracking-tight text-foreground tabular-nums leading-none">
                    {isLoading ? (
                      <SkeletonLoader className="h-7 w-14 my-0.5" />
                    ) : (
                      kpi.value
                    )}
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-foreground/95 leading-snug">
                    {kpi.label}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {kpi.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Institutional Network (Consolidated Divider Summary) */}
      <section
        aria-label="Institutional Network"
        className="rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <Building2 className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
                Institutional Network
              </h2>
              <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                Affiliated universities, campus placements, onboarding approvals, and placement rate
              </p>
            </div>
          </div>

          <Link
            href="/admin/colleges"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap self-start sm:self-auto"
          >
            <span>Manage Network</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-px bg-border/60 dark:bg-white/[0.06] rounded-xl border border-border/60 dark:border-white/[0.06] overflow-hidden">
          <Link
            href="/admin/colleges"
            className="bg-background dark:bg-[#0b0e16] hover:bg-muted/30 dark:hover:bg-[#111622] p-3.5 sm:p-4 transition-colors min-w-0 flex flex-col justify-between gap-1"
          >
            <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-tight">
              {isLoading ? <SkeletonLoader className="h-6 w-10" /> : metrics?.totalColleges ?? 0}
            </div>
            <div className="text-xs font-medium text-muted-foreground leading-snug">
              Affiliated Universities
            </div>
          </Link>

          <Link
            href="/admin/colleges?status=ACTIVE"
            className="bg-background dark:bg-[#0b0e16] hover:bg-muted/30 dark:hover:bg-[#111622] p-3.5 sm:p-4 transition-colors min-w-0 flex flex-col justify-between gap-1"
          >
            <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-tight">
              {isLoading ? <SkeletonLoader className="h-6 w-10" /> : metrics?.activeColleges ?? 0}
            </div>
            <div className="text-xs font-medium text-muted-foreground leading-snug">
              Active Campus Placements
            </div>
          </Link>

          <Link
            href="/admin/college-approvals"
            className="bg-background dark:bg-[#0b0e16] hover:bg-muted/30 dark:hover:bg-[#111622] p-3.5 sm:p-4 transition-colors min-w-0 flex flex-col justify-between gap-1"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-tight">
                {isLoading ? <SkeletonLoader className="h-6 w-10" /> : metrics?.pendingColleges ?? 0}
              </span>
              {!isLoading && (metrics?.pendingColleges ?? 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
                  Review
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-muted-foreground leading-snug">
              Pending Onboarding Approvals
            </div>
          </Link>

          <Link
            href="/admin/college-analytics"
            className="bg-background dark:bg-[#0b0e16] hover:bg-muted/30 dark:hover:bg-[#111622] p-3.5 sm:p-4 transition-colors min-w-0 flex flex-col justify-between gap-1"
          >
            <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-tight">
              {isLoading ? (
                <SkeletonLoader className="h-6 w-14" />
              ) : (
                `${metrics?.institutionalPlacementRate ?? 0}%`
              )}
            </div>
            <div className="text-xs font-medium text-muted-foreground leading-snug">
              Cross-Campus Placement Rate
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Compact Grouped Administrative Quick Actions Toolbar */}
      <section
        aria-label="Administrative Quick Actions"
        className="rounded-xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] px-4 py-3 space-y-2.5"
      >
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Administrative Quick Actions
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-start divide-y divide-border/50 dark:divide-white/[0.06] lg:divide-y-0 lg:gap-x-6 lg:gap-y-2.5">
          {QUICK_ACTION_GROUPS.map((group) => (
            <div
              key={group.group}
              data-testid={`admin-quick-group-${group.group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className="flex flex-col gap-1.5 min-w-0 py-2 first:pt-0 last:pb-0 lg:py-0"
            >
              <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                {group.group}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="inline-flex items-center gap-1.5 h-8 sm:h-7 px-2.5 rounded-lg bg-muted/40 dark:bg-white/[0.03] hover:bg-muted/75 dark:hover:bg-white/[0.07] border border-border/70 dark:border-white/[0.07] hover:border-blue-500/40 text-xs font-medium text-foreground whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Two-Column Operational Area: Platform Telemetry & Recent Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Platform Telemetry */}
        <section
          aria-label="Platform Telemetry"
          className="lg:col-span-7 rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 space-y-3 min-w-0"
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <BarChart3 className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
                Platform Telemetry
              </h2>
              <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                Operational metrics calculated directly from live platform records
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-muted/20 dark:bg-[#121723]/80 border border-border/70 dark:border-white/[0.06] space-y-0.5">
              <span className="text-xs font-medium text-muted-foreground block">
                Verification Approval Rate
              </span>
              <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-snug">
                {isLoading ? <SkeletonLoader className="h-6 w-16 my-0.5" /> : `${metrics?.verificationRate ?? 0}%`}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Decided student verification ratio
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/20 dark:bg-[#121723]/80 border border-border/70 dark:border-white/[0.06] space-y-0.5">
              <span className="text-xs font-medium text-muted-foreground block">
                Average Verification Turnaround
              </span>
              <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-snug">
                {isLoading ? (
                  <SkeletonLoader className="h-6 w-16 my-0.5" />
                ) : (
                  `${metrics?.avgVerificationTimeHours ?? 0} hrs`
                )}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Submission to admin review decision
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/20 dark:bg-[#121723]/80 border border-border/70 dark:border-white/[0.06] space-y-0.5">
              <span className="text-xs font-medium text-muted-foreground block">
                Active Applications
              </span>
              <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums leading-snug">
                {isLoading ? <SkeletonLoader className="h-6 w-16 my-0.5" /> : metrics?.totalApplications ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Across campus &amp; corporate recruitment drives
              </p>
            </div>

            <div
              className={cn(
                "p-3 rounded-xl border space-y-0.5",
                (metrics?.suspiciousAttempts ?? 0) > 0
                  ? "bg-rose-500/5 border-rose-500/25"
                  : "bg-muted/20 dark:bg-[#121723]/80 border-border/70 dark:border-white/[0.06]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  High-Risk Verification Alerts
                </span>
                {!isLoading && (metrics?.suspiciousAttempts ?? 0) > 0 && (
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
              </div>
              <div
                className={cn(
                  "text-lg sm:text-xl font-bold tabular-nums leading-snug",
                  (metrics?.suspiciousAttempts ?? 0) > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-foreground"
                )}
              >
                {isLoading ? <SkeletonLoader className="h-6 w-16 my-0.5" /> : metrics?.suspiciousAttempts ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Requests flagged for heuristic or identity inspection
              </p>
            </div>
          </div>

          {/* Honest Live Queue Breakdown (No fabricated historical chart) */}
          <div className="p-2.5 sm:p-3 rounded-xl bg-background/60 dark:bg-[#0b0e16] border border-border/60 dark:border-white/[0.06] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground/90">
                Verification Queue Composition
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {totalVerificationRecords} total records
              </span>
            </div>

            {totalVerificationRecords > 0 ? (
              <div className="h-1.5 rounded-full bg-muted/50 dark:bg-white/[0.06] overflow-hidden flex">
                {verifiedCount > 0 && (
                  <div
                    style={{ width: `${(verifiedCount / totalVerificationRecords) * 100}%` }}
                    className="bg-emerald-500 h-full"
                    title={`Approved: ${verifiedCount}`}
                  />
                )}
                {pendingVerificationValue > 0 && (
                  <div
                    style={{ width: `${(pendingVerificationValue / totalVerificationRecords) * 100}%` }}
                    className="bg-amber-500 h-full"
                    title={`Pending / Under Review: ${pendingVerificationValue}`}
                  />
                )}
                {awaitingInfoCount > 0 && (
                  <div
                    style={{ width: `${(awaitingInfoCount / totalVerificationRecords) * 100}%` }}
                    className="bg-blue-500 h-full"
                    title={`Needs Info: ${awaitingInfoCount}`}
                  />
                )}
                {rejectedCount > 0 && (
                  <div
                    style={{ width: `${(rejectedCount / totalVerificationRecords) * 100}%` }}
                    className="bg-rose-500 h-full"
                    title={`Rejected: ${rejectedCount}`}
                  />
                )}
              </div>
            ) : (
              <div className="h-1.5 rounded-full bg-muted/50 dark:bg-white/[0.06]" />
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Approved: <strong className="text-foreground tabular-nums">{verifiedCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Pending: <strong className="text-foreground tabular-nums">{pendingVerificationValue}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Needs Info: <strong className="text-foreground tabular-nums">{awaitingInfoCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Rejected: <strong className="text-foreground tabular-nums">{rejectedCount}</strong>
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT: Recent Audit Stream */}
        <section
          aria-label="Recent Audit Stream"
          className="lg:col-span-5 rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 space-y-2.5 min-w-0"
        >
          <div className="flex items-start sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                <FileText className="w-4 h-4 text-blue-500 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
                  Recent Audit Stream
                </h2>
                <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                  Latest immutable governance events
                </p>
              </div>
            </div>

            <Link
              href="/admin/audit-logs"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap pt-0.5 sm:pt-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="divide-y divide-border/60 dark:divide-white/[0.06]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-2.5 first:pt-1 last:pb-1 space-y-1.5 animate-pulse">
                  <div className="flex justify-between gap-2">
                    <div className="h-3.5 w-32 bg-muted rounded" />
                    <div className="h-3 w-20 bg-muted rounded" />
                  </div>
                  <div className="h-3 w-5/6 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : recentAudits.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-border/80 dark:border-white/[0.08] text-center text-xs text-muted-foreground">
              No recent audit events recorded.
            </div>
          ) : (
            <div className="divide-y divide-border/60 dark:divide-white/[0.06]">
              {recentAudits.slice(0, 3).map((entry) => {
                const severity = classifyAuditSeverity(entry);
                return (
                  <article
                    key={entry.id}
                    data-testid={`admin-audit-event-${entry.id}`}
                    className="py-2.5 first:pt-0.5 last:pb-0.5 space-y-1 min-w-0"
                  >
                    <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between gap-1 min-[420px]:gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "w-2 h-2 rounded-full shrink-0",
                            severity.tone === "critical"
                              ? "bg-rose-500"
                              : severity.tone === "warning"
                              ? "bg-amber-500"
                              : severity.tone === "positive"
                              ? "bg-emerald-500"
                              : "bg-blue-500"
                          )}
                        />
                        <h3 className="text-[13px] font-semibold text-foreground leading-snug sm:truncate">
                          {formatAuditActionLabel(entry.action)}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 leading-none",
                            severity.tone === "critical"
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                              : severity.tone === "warning"
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                              : severity.tone === "positive"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25"
                          )}
                        >
                          {severity.label}
                        </span>
                      </div>

                      <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap shrink-0 pl-3.5 min-[420px]:pl-0">
                        {formatAuditTimestamp(entry.timestamp)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 pl-3.5 leading-snug">
                      {entry.details}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pl-3.5 text-[11px] text-muted-foreground">
                      <span>
                        Actor: <strong className="font-medium text-foreground/90">{entry.admin}</strong>
                      </span>
                      {entry.targetName && (
                        <span className="truncate max-w-[180px] text-foreground/75">
                          Target: {entry.targetName}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 6. Primary Actionable Section: Pending Verification Spotlight */}
      <section
        aria-label="Pending Verification Spotlight"
        className="rounded-2xl bg-card dark:bg-[#0e121b] border border-border/80 dark:border-white/[0.08] p-4 sm:p-5 space-y-4 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-muted/50 dark:bg-white/[0.04] border border-border/60 dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <ShieldCheck className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
                Pending Verification Spotlight
              </h2>
              <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                Priority and high-risk student verification requests awaiting administrator decision
              </p>
            </div>
          </div>

          <Link
            href="/admin/verification"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap self-start sm:self-auto"
          >
            <span>View Full Queue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Desktop Table (lg+) */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border/70 dark:border-white/[0.07] text-[11px] font-medium text-muted-foreground">
                <th className="py-2.5 pr-3 font-medium">Student</th>
                <th className="py-2.5 px-2.5 font-medium">College &amp; Degree</th>
                <th className="py-2.5 px-2.5 font-medium">Method</th>
                <th className="py-2.5 px-2.5 font-medium">Risk Level</th>
                <th className="py-2.5 px-2.5 font-medium">Submitted</th>
                <th className="py-2.5 px-2.5 font-medium">Status</th>
                <th className="py-2.5 pl-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 dark:divide-white/[0.06]">
              {isLoading ? (
                [1, 2, 3].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 pr-3"><SkeletonLoader className="h-4 w-32" /></td>
                    <td className="py-3.5 px-2.5"><SkeletonLoader className="h-4 w-44" /></td>
                    <td className="py-3.5 px-2.5"><SkeletonLoader className="h-4 w-24" /></td>
                    <td className="py-3.5 px-2.5"><SkeletonLoader className="h-4 w-16" /></td>
                    <td className="py-3.5 px-2.5"><SkeletonLoader className="h-4 w-20" /></td>
                    <td className="py-3.5 px-2.5"><SkeletonLoader className="h-5 w-20 rounded-full" /></td>
                    <td className="py-3.5 pl-2.5 text-right"><SkeletonLoader className="h-8 w-20 ml-auto rounded-lg" /></td>
                  </tr>
                ))
              ) : spotlightItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                    No pending verification requests in the queue.
                  </td>
                </tr>
              ) : (
                spotlightItems.map(({ request: req, isOverdue, submittedLabel }) => {
                  const isHighRisk = req.riskLevel === "High";
                  return (
                    <tr
                      key={req.verificationId}
                      data-testid={`admin-spotlight-row-${req.verificationId}`}
                      className={cn(
                        "transition-colors",
                        isHighRisk
                          ? "bg-rose-500/[0.04] hover:bg-rose-500/[0.08]"
                          : isOverdue
                          ? "bg-amber-500/[0.03] hover:bg-amber-500/[0.07]"
                          : "hover:bg-muted/30 dark:hover:bg-white/[0.02]"
                      )}
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5 min-w-0 max-w-[205px]">
                          <Avatar
                            src={req.student.avatar}
                            name={req.student.fullName}
                            alt={req.student.fullName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-foreground truncate">
                              {req.student.fullName}
                            </div>
                            {isOverdue && (
                              <span className="inline-flex items-center text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                Overdue (&gt;48h)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2.5">
                        <span className="text-[13px] font-medium text-foreground/90 truncate block max-w-[215px]">
                          {req.student.college} • {req.student.degree}
                        </span>
                      </td>

                      <td className="py-3 px-2.5 text-muted-foreground whitespace-nowrap">
                        {req.verificationMethod}
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <RiskIndicator risk={req.riskLevel} />
                      </td>

                      <td className="py-3 px-2.5 text-muted-foreground tabular-nums whitespace-nowrap">
                        {submittedLabel}
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <div className="shrink-0 whitespace-nowrap">
                      <StatusBadge status={req.status} />
                    </div>
                      </td>

                      <td className="py-3 pl-2.5 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/verification/${encodeURIComponent(req.verificationId)}`}
                          className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded-lg bg-background/70 dark:bg-[#141925] hover:bg-muted/70 dark:hover:bg-[#1a2132] border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-blue-600 dark:text-blue-400 transition-colors"
                        >
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile & Tablet Verification Cards (< lg) */}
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
          ) : spotlightItems.length === 0 ? (
            <div className="md:col-span-2 py-6 text-center text-xs text-muted-foreground">
              No pending verification requests in the queue.
            </div>
          ) : (
            spotlightItems.map(({ request: req, isOverdue, submittedLabel }) => {
              const isHighRisk = req.riskLevel === "High";
              return (
                <article
                  key={req.verificationId}
                  data-testid={`admin-spotlight-card-${req.verificationId}`}
                  className={cn(
                    "p-3.5 rounded-xl border space-y-3 min-w-0",
                    isHighRisk
                      ? "bg-rose-500/[0.04] border-rose-500/30"
                      : isOverdue
                      ? "bg-amber-500/[0.03] border-amber-500/25"
                      : "bg-muted/20 dark:bg-[#121723]/80 border-border/70 dark:border-white/[0.06]"
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={req.student.avatar}
                        name={req.student.fullName}
                        alt={req.student.fullName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-foreground leading-snug">
                          {req.student.fullName}
                        </div>
                        <div className="text-[11px] text-muted-foreground leading-snug">
                          {req.student.college} • {req.student.degree}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 whitespace-nowrap">
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border/60 dark:border-white/[0.06] text-[11px]">
                    <div className="min-w-0">
                      <span className="text-muted-foreground block">Method</span>
                      <span className="font-medium text-foreground leading-snug block">
                        {req.verificationMethod}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-muted-foreground block">Risk</span>
                      <RiskIndicator risk={req.riskLevel} />
                    </div>
                    <div className="min-w-0 min-[360px]:col-span-2 sm:col-span-1">
                      <span className="text-muted-foreground block">Submitted</span>
                      <span className="font-medium text-foreground leading-snug block tabular-nums">
                        {submittedLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {isOverdue ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                        Overdue (&gt;48h)
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        {req.priority}
                      </span>
                    )}

                    <Link
                      href={`/admin/verification/${encodeURIComponent(req.verificationId)}`}
                      className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded-lg bg-background/70 dark:bg-[#141925] hover:bg-muted/70 border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-blue-600 dark:text-blue-400 transition-colors shrink-0"
                    >
                      <span>Review</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

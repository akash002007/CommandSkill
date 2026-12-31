"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Dna,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  FolderGit2,
  AlertCircle,
  Lock,
  Info,
  Layers,
  FileCheck2,
  Link2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { CompactDNAHelix } from "@/components/career-dna/CompactDNAHelix";
import { getCareerDNAScoreRating } from "@/components/career-dna/career-dna-dimensions";
import { useAuth } from "@/context/AuthContext";
import { canAccessStudentFeatures } from "@/lib/student-access-policy";
import { getClientAuthHeaders } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

interface CareerDNASummaryData {
  connected: boolean;
  exists: boolean;
  score?: number;
  scoreLabel?: string;
  analysisConfidence?: number;
  trend?: string | null;
  dimensionsCount?: number;
  evidenceCount?: number;
  projectsAnalyzed?: number;
  isStale?: boolean;
  lastAnalyzedAt?: string;
  message?: string;
}

interface CareerDNASummaryCardProps {
  userId?: string;
}

export function CareerDNASummaryCard({ userId }: CareerDNASummaryCardProps) {
  const { user } = useAuth();
  const [data, setData] = useState<CareerDNASummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const fetchSummary = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      setData(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/career-dna/summary?userId=${encodeURIComponent(userId)}`,
        {
          headers: getClientAuthHeaders(),
        }
      );
      if (res.ok) {
        const json: CareerDNASummaryData = await res.json();
        setData(json);
      } else {
        setError("Unable to load Career DNA summary.");
      }
    } catch (err) {
      console.warn("Failed to fetch Career DNA summary:", err);
      setError("Network error loading Career DNA.");
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleReanalyze = async () => {
    if (!userId) return;
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/integrations/github/sync", {
        method: "POST",
        headers: getClientAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        setTimeout(() => {
          fetchSummary();
          setIsRefreshing(false);
        }, 1800);
      } else {
        setIsRefreshing(false);
      }
    } catch {
      setIsRefreshing(false);
    }
  };

  // 0. Verification Lock State (compact layout preserving verification policy)
  if (!canAccessStudentFeatures(user)) {
    return (
      <Card
        data-testid="career-dna-summary-card"
        className="p-5 sm:p-6 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] shadow-xs dark:shadow-none min-w-0"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center min-w-0">
          <div className="lg:col-span-5 space-y-2.5 min-w-0">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                <Dna className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                    Career DNA
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                    <Lock className="w-2.5 h-2.5" /> Verification Required
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Verify your student status to compute your evidence-backed Career DNA score.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 opacity-40">
            <CompactDNAHelix className="h-16 sm:h-20" />
          </div>

          <div className="lg:col-span-3 flex lg:justify-end">
            <Link
              href="/dashboard/documents"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap w-full sm:w-auto"
            >
              Complete Verification
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // 1. Loading State
  if (isLoading) {
    return (
      <Card
        data-testid="career-dna-summary-card"
        className="p-5 sm:p-6 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] animate-pulse"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted" />
              <div className="space-y-1.5">
                <div className="w-28 h-4 rounded bg-muted" />
                <div className="w-52 h-3 rounded bg-muted/60" />
              </div>
            </div>
            <div className="w-36 h-7 rounded bg-muted" />
            <div className="w-full max-w-xs h-2 rounded-full bg-muted" />
          </div>
          <div className="lg:col-span-4 h-20 rounded-xl bg-muted/40" />
          <div className="lg:col-span-3 space-y-2 lg:flex lg:flex-col lg:items-end">
            <div className="w-36 h-3 rounded bg-muted" />
            <div className="w-40 h-3 rounded bg-muted/70" />
            <div className="w-40 h-9 rounded-xl bg-muted mt-2" />
          </div>
        </div>
      </Card>
    );
  }

  // 2. Error State
  if (error) {
    return (
      <Card
        data-testid="career-dna-summary-card"
        className="p-5 rounded-2xl border border-rose-500/25 bg-rose-50/40 dark:bg-rose-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Career DNA Unavailable</h3>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchSummary}
          className="text-xs font-semibold shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Retry
        </Button>
      </Card>
    );
  }

  // 3. Not Connected / Not Yet Computed State
  if (!data || (!data.connected && !data.exists)) {
    return (
      <Card
        data-testid="career-dna-summary-card"
        className="p-5 sm:p-6 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] shadow-xs dark:shadow-none min-w-0 relative"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center min-w-0">
          <div className="lg:col-span-5 space-y-2 min-w-0">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                <Dna className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 relative">
                  <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                    Career DNA
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowInfo((prev) => !prev)}
                    onBlur={() => setShowInfo(false)}
                    aria-label="How Career DNA is calculated"
                    className="text-muted-foreground/75 hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                  {showInfo && (
                    <div
                      role="tooltip"
                      className="absolute left-0 top-full mt-1.5 z-30 w-64 p-2.5 rounded-xl bg-popover border border-border shadow-xl text-[11px] text-muted-foreground leading-relaxed"
                    >
                      Computed from your verified GitHub repositories, technical assessments, certifications, and academic evidence.
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Connect GitHub or coding profiles to generate your verified talent signature.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 opacity-55">
            <CompactDNAHelix className="h-16 sm:h-20" />
          </div>

          <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-2">
            <Link
              href="/dashboard/connected-accounts"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border dark:border-white/[0.1] hover:bg-muted/60 text-foreground text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              Connect GitHub
            </Link>
            <Link
              href="/dashboard/career-dna"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Explore Career DNA
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // 4. Connected but Career DNA Analysis Pending
  if (!data.exists) {
    return (
      <Card
        data-testid="career-dna-summary-card"
        className="p-5 sm:p-6 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] shadow-xs dark:shadow-none min-w-0"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center min-w-0">
          <div className="lg:col-span-5 space-y-2 min-w-0">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                <Dna className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                  Career DNA
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your accounts are synced. Run analysis to compute your verified Career DNA score.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 opacity-70">
            <CompactDNAHelix className="h-16 sm:h-20" />
          </div>

          <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-2">
            <button
              type="button"
              onClick={handleReanalyze}
              disabled={isRefreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")} />
              {isRefreshing ? "Analyzing..." : "Analyze Career DNA"}
            </button>
          </div>
        </div>
      </Card>
    );
  }

  // 5. Full Compact Connected Summary Card (Matches Reference Screenshot)
  const score = Math.max(0, Math.min(100, Math.round(data.score ?? 0)));
  const rating = getCareerDNAScoreRating(score);
  const statusText = data.scoreLabel || rating.label;
  const dimensionsCount = data.dimensionsCount ?? 7;
  const evidenceCount = data.evidenceCount ?? 0;
  const projectsAnalyzed = data.projectsAnalyzed ?? 0;
  const trend = data.trend;
  const isStale = Boolean(data.isStale);

  return (
    <Card
      data-testid="career-dna-summary-card"
      className="p-5 sm:p-6 rounded-2xl border border-border/80 dark:border-white/[0.08] bg-card dark:bg-[#0f1420] shadow-xs dark:shadow-none min-w-0 relative"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center min-w-0">
        {/* Left: Icon + Title + Score + Readiness + Progress Bar */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-blue-500/12 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
              <Dna className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 relative">
                <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                  Career DNA
                </h2>
                <button
                  type="button"
                  onClick={() => setShowInfo((prev) => !prev)}
                  onBlur={() => setShowInfo(false)}
                  aria-label="How Career DNA is calculated"
                  className="text-muted-foreground/75 hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
                {showInfo && (
                  <div
                    role="tooltip"
                    className="absolute left-0 top-full mt-1.5 z-30 w-64 p-2.5 rounded-xl bg-popover border border-border shadow-xl text-[11px] text-muted-foreground leading-relaxed"
                  >
                    Computed from your verified GitHub repositories, technical assessments, certifications, and academic evidence.
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                Your professional identity, powered by verified evidence.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                {score}%
              </span>
              <span
                className={cn(
                  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                  rating.variant === "emerald"
                    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                    : rating.variant === "blue"
                    ? "bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25"
                    : "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25"
                )}
              >
                {statusText}
              </span>
            </div>

            <div className="w-full max-w-[260px] h-2 rounded-full bg-muted dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        </div>

        {/* Middle: Compact Horizontal Electric-Blue DNA Helix */}
        <div className="lg:col-span-4 flex items-center justify-center min-w-0 py-1">
          <CompactDNAHelix className="h-20 sm:h-24" />
        </div>

        {/* Right: Real Compact Metrics + Explore Career DNA CTA */}
        <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-end justify-between gap-4 min-w-0">
          <div className="space-y-2 text-xs min-w-0 w-full sm:w-auto">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Layers className="w-3.5 h-3.5 text-muted-foreground/80 shrink-0" />
              <span>
                <strong className="font-semibold text-foreground tabular-nums">
                  {dimensionsCount}
                </strong>{" "}
                Dimensions
              </span>
            </div>

            <div className="flex items-center gap-2 text-muted-foreground">
              <FileCheck2 className="w-3.5 h-3.5 text-muted-foreground/80 shrink-0" />
              <span>
                <strong className="font-semibold text-foreground tabular-nums">
                  {evidenceCount}
                </strong>{" "}
                Verified Evidence
              </span>
            </div>

            {trend ? (
              <div className="flex items-center gap-2 text-emerald-500 font-medium">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>{trend}</span>
              </div>
            ) : projectsAnalyzed > 0 ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <FolderGit2 className="w-3.5 h-3.5 text-muted-foreground/80 shrink-0" />
                <span>
                  <strong className="font-semibold text-foreground tabular-nums">
                    {projectsAnalyzed}
                  </strong>{" "}
                  Projects Analyzed
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto lg:w-full lg:justify-end">
            {isStale && (
              <button
                type="button"
                onClick={handleReanalyze}
                disabled={isRefreshing}
                title="GitHub data updated — refresh Career DNA"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/15 transition-colors cursor-pointer"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")} />
                <span>{isRefreshing ? "Syncing" : "Refresh"}</span>
              </button>
            )}

            <Link
              href="/dashboard/career-dna"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap w-full sm:w-auto shadow-xs shadow-blue-600/20"
            >
              <span>Explore Career DNA</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

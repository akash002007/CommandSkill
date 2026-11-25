"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Briefcase,
  ChevronRight,
  FileText,
  Layers,
  ShieldCheck,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { cn } from "@/lib/utils";
import type { RecruitmentDrive } from "@/types";

export type DrivePipelineStageKey =
  | "screening"
  | "selection"
  | "assessments"
  | "interviews"
  | "results";

interface StageTabDefinition {
  key: DrivePipelineStageKey;
  step: number;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DRIVE_PIPELINE_TABS: StageTabDefinition[] = [
  {
    key: "screening",
    step: 1,
    label: "Screening & Eligibility",
    shortLabel: "Screening",
    icon: ShieldCheck,
  },
  {
    key: "selection",
    step: 2,
    label: "Selection Pipeline",
    shortLabel: "Selection",
    icon: Layers,
  },
  {
    key: "assessments",
    step: 3,
    label: "Assessments",
    shortLabel: "Assessments",
    icon: FileText,
  },
  {
    key: "interviews",
    step: 4,
    label: "Interviews",
    shortLabel: "Interviews",
    icon: Video,
  },
  {
    key: "results",
    step: 5,
    label: "Results & Merit",
    shortLabel: "Results",
    icon: Award,
  },
];

export function DrivePipelineLayout({
  driveId,
  children,
}: {
  driveId: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drive, setDrive] = useState<RecruitmentDrive | null>(null);
  const [allDrives, setAllDrives] = useState<RecruitmentDrive[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      try {
        const [driveRes, listRes] = await Promise.all([
          fetch(`/api/recruiter/drives/${driveId}`),
          fetch("/api/recruiter/drives"),
        ]);
        if (!active) return;
        if (driveRes.ok) {
          const d = await driveRes.json();
          setDrive(d.drive || null);
        } else {
          setDrive(null);
        }
        if (listRes.ok) {
          const l = await listRes.json();
          setAllDrives(l.drives || []);
        }
      } catch {
        if (active) setDrive(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [driveId]);

  const activeStageKey: DrivePipelineStageKey =
    DRIVE_PIPELINE_TABS.find((t) => pathname.endsWith(`/${t.key}`))?.key || "screening";

  const activeStepIndex = DRIVE_PIPELINE_TABS.findIndex((t) => t.key === activeStageKey);

  const handleSwitchDrive = (nextDriveId: string) => {
    if (!nextDriveId || nextDriveId === driveId) return;
    router.push(`/dashboard/recruiter/drives/${nextDriveId}/${activeStageKey}`);
  };

  return (
    <RoleGuard allowedRole="recruiter">
      <div className="space-y-6 min-w-0">
        {/* Top Breadcrumb + Drive Header Card */}
        <div className="p-4 sm:p-6 rounded-2xl bg-card border border-border/80 shadow-xs space-y-4 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground min-w-0">
              <Link
                href="/dashboard/recruiter/drives"
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Recruitment Drives</span>
              </Link>
              <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <span className="font-semibold text-foreground truncate max-w-full sm:max-w-[260px]">
                {isLoading ? "Loading drive..." : drive?.title || driveId}
              </span>
            </div>

            {allDrives.length > 1 && (
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0 w-full sm:w-auto">
                <label
                  htmlFor="drive-pipeline-switcher"
                  className="text-[11px] font-semibold text-muted-foreground shrink-0"
                >
                  Switch Drive:
                </label>
                <select
                  id="drive-pipeline-switcher"
                  value={driveId}
                  onChange={(e) => handleSwitchDrive(e.target.value)}
                  className="h-8 px-2.5 text-xs font-semibold rounded-xl bg-muted/50 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto sm:max-w-[280px] min-w-0 truncate"
                >
                  {allDrives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{drive?.company || "Recruitment Drive"}</span>
                </span>
                {drive?.status && (
                  <Badge variant="purple" size="sm" className="text-[10px] font-bold">
                    {drive.status.replace(/_/g, " ")}
                  </Badge>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight leading-snug line-clamp-2 break-words">
                {isLoading ? "Loading Drive Workspace..." : drive?.title || "Drive Not Found"}
              </h1>
              {drive && (
                <p className="text-xs text-muted-foreground">
                  {drive.position} &bull; {drive.department} &bull; {drive.location} &bull;{" "}
                  <strong className="text-foreground">{drive.openingsCount} Openings</strong>
                </p>
              )}
            </div>

            {drive && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full lg:w-auto shrink-0">
                <div className="px-3 py-2 rounded-xl bg-muted/50 border border-border/60 text-center">
                  <div className="text-sm font-black text-foreground">{drive.applicantsCount}</div>
                  <div className="text-[10px] text-muted-foreground">Applied</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center text-emerald-600 dark:text-emerald-400">
                  <div className="text-sm font-black">{drive.eligibleCount}</div>
                  <div className="text-[10px]">Eligible</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center text-blue-600 dark:text-blue-400">
                  <div className="text-sm font-black">{drive.shortlistedCount}</div>
                  <div className="text-[10px]">Shortlisted</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center text-purple-600 dark:text-purple-400">
                  <div className="text-sm font-black">{drive.selectedCount}</div>
                  <div className="text-[10px]">Selected</div>
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Pipeline Stage Stepper / Tab Bar */}
          <nav
            aria-label="Drive pipeline stages"
            className="pt-2 border-t border-border/70 overflow-x-auto no-scrollbar"
          >
            <ol className="flex items-center gap-2 min-w-max">
              {DRIVE_PIPELINE_TABS.map((tab, idx) => {
                const Icon = tab.icon;
                const href = `/dashboard/recruiter/drives/${driveId}/${tab.key}`;
                const isActive = tab.key === activeStageKey;
                const isPriorStep = idx < activeStepIndex;

                return (
                  <li key={tab.key} className="flex items-center gap-2">
                    <Link
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                        isActive
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white border-transparent shadow-md shadow-blue-500/20 font-bold"
                          : isPriorStep
                          ? "bg-muted/60 text-foreground border-border/80 hover:bg-muted"
                          : "bg-card text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <span
                        className={cn(
                          "w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0",
                          isActive
                            ? "bg-white/20 text-white"
                            : isPriorStep
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {tab.step}
                      </span>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </Link>
                    {idx < DRIVE_PIPELINE_TABS.length - 1 && (
                      <ChevronRight
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* Active Stage Panel Content */}
        {children}
      </div>
    </RoleGuard>
  );
}


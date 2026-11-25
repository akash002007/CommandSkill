"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Building2,
  Dna,
  Download,
  Layers,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { CompaniesAnalyticsPanel } from "@/components/college/analytics/CompaniesAnalyticsPanel";
import { DepartmentsAnalyticsPanel } from "@/components/college/analytics/DepartmentsAnalyticsPanel";
import { SkillsCareerDnaPanel } from "@/components/college/analytics/SkillsCareerDnaPanel";
import { TrendsVelocityPanel } from "@/components/college/analytics/TrendsVelocityPanel";

export type CollegeAnalyticsTabId = "companies" | "departments" | "skills" | "trends";

const VALID_ANALYTICS_TABS = new Set<CollegeAnalyticsTabId>([
  "companies",
  "departments",
  "skills",
  "trends",
]);

function normalizeAnalyticsTab(raw: string | null): CollegeAnalyticsTabId {
  const val = (raw || "").trim().toLowerCase() as CollegeAnalyticsTabId;
  return VALID_ANALYTICS_TABS.has(val) ? val : "trends";
}

function CollegeAnalyticsWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<CollegeAnalyticsTabId>(() =>
    normalizeAnalyticsTab(searchParams.get("tab"))
  );

  useEffect(() => {
    setActiveTab(normalizeAnalyticsTab(searchParams.get("tab")));
  }, [searchParams]);

  const handleTabChange = (nextId: string) => {
    const normalized = normalizeAnalyticsTab(nextId);
    setActiveTab(normalized);
    router.replace(`/college/analytics?tab=${normalized}`, { scroll: false });
  };

  const tabs: TabItem[] = [
    {
      id: "companies",
      label: "Companies",
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: "departments",
      label: "Departments",
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: "skills",
      label: "Skills & Career DNA",
      icon: <Dna className="w-4 h-4" />,
    },
    {
      id: "trends",
      label: "Trends & Velocity",
      icon: <TrendingUp className="w-4 h-4" />,
    },
  ];

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Institutional Placement Analytics &amp; Intelligence</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Unified analytics across corporate recruiters, academic departments, verified Career DNA skills, and hiring velocity.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="text-xs shrink-0 self-start sm:self-auto"
          rightIcon={<Download className="w-3.5 h-3.5" />}
          onClick={() => alert("Exporting Placement Analytics PDF...")}
        >
          Export Annual Report
        </Button>
      </div>

      {/* Consolidated Analytics Tabs */}
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        variant="line"
      />

      {/* Active Tab View */}
      {activeTab === "companies" && <CompaniesAnalyticsPanel />}
      {activeTab === "departments" && <DepartmentsAnalyticsPanel />}
      {activeTab === "skills" && <SkillsCareerDnaPanel />}
      {activeTab === "trends" && <TrendsVelocityPanel />}
    </div>
  );
}

export default function CollegeAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-8 w-72 bg-muted rounded-lg" />
          <div className="h-10 w-full max-w-lg bg-muted rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="h-28 bg-muted rounded-2xl" />
            <div className="h-28 bg-muted rounded-2xl" />
            <div className="h-28 bg-muted rounded-2xl" />
            <div className="h-28 bg-muted rounded-2xl" />
          </div>
        </div>
      }
    >
      <CollegeAnalyticsWorkspaceInner />
    </Suspense>
  );
}

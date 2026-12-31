"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  X,
  ShieldCheck,
  FileText,
  Github,
  Code2,
  Filter,
  ArrowUpDown,
  Dna,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  CareerDNA,
  CodeforcesConnection,
  GitHubConnection,
  HuggingFaceConnectionRecord,
  LeetCodeConnection,
  ResumeRecord,
} from "@/types";
import { CertificatesList } from "./CertificatesList";

interface FullCareerDNAModalProps {
  isOpen: boolean;
  onClose: () => void;
  careerDNA?: Partial<CareerDNA> | null;
  githubConnection?: GitHubConnection | null;
  codeforcesConnection?: CodeforcesConnection | null;
  leetcodeConnection?: LeetCodeConnection | null;
  huggingfaceConnection?: HuggingFaceConnectionRecord | null;
  activeResume?: ResumeRecord | null;
  onCertificatesChanged?: () => void;
  onOpenResumeModal: () => void;
  onRecalculate: () => void;
  isRecalculating: boolean;
}

export function FullCareerDNAModal({
  isOpen,
  onClose,
  careerDNA,
  githubConnection,
  codeforcesConnection,
  leetcodeConnection,
  huggingfaceConnection,
  activeResume,
  onCertificatesChanged,
  onOpenResumeModal,
  onRecalculate,
  isRecalculating,
}: FullCareerDNAModalProps) {
  const [activeTab, setActiveTab] = useState<"evidence" | "sources" | "certificates">("evidence");
  const [evidenceFilter, setEvidenceFilter] = useState<string>("all");
  const [evidenceSort, setEvidenceSort] = useState<"confidence" | "name">("confidence");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const rawEvidences = useMemo(() => {
    return Array.isArray(careerDNA?.evidences) ? careerDNA.evidences : [];
  }, [careerDNA?.evidences]);

  const availableSources = useMemo(() => {
    const sources = new Set<string>(["all"]);
    for (const ev of rawEvidences) {
      if (ev.source) sources.add(String(ev.source));
    }
    return Array.from(sources);
  }, [rawEvidences]);

  const filteredEvidences = useMemo(() => {
    return rawEvidences
      .filter((ev) => {
        if (evidenceFilter === "all") return true;
        return String(ev.source || "").toLowerCase() === evidenceFilter.toLowerCase();
      })
      .sort((a, b) => {
        if (evidenceSort === "confidence") {
          return (b.confidence || 0) - (a.confidence || 0);
        }
        return String(a.repositoryName || "").localeCompare(String(b.repositoryName || ""));
      });
  }, [rawEvidences, evidenceFilter, evidenceSort]);

  if (!isOpen) return null;

  const sourceRows = [
    {
      label: "Active Resume",
      icon: FileText,
      status: activeResume ? "ANALYZED" : careerDNA?.sourceStatuses?.resume || "NOT_CONNECTED",
      detail: activeResume
        ? `${activeResume.fileName}`
        : "Upload your resume to analyze experience and skills",
      score: careerDNA?.sourceBreakdown?.resumeScore ?? null,
    },
    {
      label: "GitHub Repositories",
      icon: Github,
      status: githubConnection?.syncStatus || careerDNA?.sourceStatuses?.github || "NOT_CONNECTED",
      detail: githubConnection
        ? `@${githubConnection.githubUsername} • ${githubConnection.repositoriesCount ?? careerDNA?.githubStats?.totalRepos ?? 0} repositories`
        : "Not connected yet",
      score: careerDNA?.sourceBreakdown?.githubScore ?? null,
    },
    {
      label: "Codeforces",
      icon: Code2,
      status: codeforcesConnection?.status === "VERIFIED" ? "ANALYZED" : "NOT_CONNECTED",
      detail: codeforcesConnection
        ? `@${codeforcesConnection.handle} • Rating ${codeforcesConnection.rating}`
        : "Not connected yet",
      score: careerDNA?.sourceBreakdown?.codeforcesScore ?? null,
    },
    {
      label: "LeetCode",
      icon: Code2,
      status: leetcodeConnection?.status === "VERIFIED" ? "ANALYZED" : "NOT_CONNECTED",
      detail: leetcodeConnection
        ? `@${leetcodeConnection.leetcodeId} • ${leetcodeConnection.totalProblemsSolved} solved`
        : "Not connected yet",
      score: careerDNA?.sourceBreakdown?.leetcodeScore ?? null,
    },
    {
      label: "Hugging Face",
      icon: Dna,
      status: huggingfaceConnection?.syncStatus === "SYNCED" ? "ANALYZED" : "NOT_CONNECTED",
      detail: huggingfaceConnection
        ? `@${huggingfaceConnection.username} • ${huggingfaceConnection.modelsCount} models`
        : "Not connected yet",
      score: careerDNA?.sourceBreakdown?.huggingfaceScore ?? null,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-dna-modal-title"
    >
      <div className="bg-card border border-border rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6 border-b border-border/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-500 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="full-dna-modal-title"
                className="text-base sm:text-lg font-bold text-foreground"
              >
                Full Career DNA Evidence &amp; Sources
              </h2>
              <p className="text-xs text-muted-foreground">
                Verified audit trail, connected platforms, and credential records.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Full Career DNA modal"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-border/50 flex flex-wrap items-center justify-between gap-3 bg-muted/20">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "evidence", label: `Evidence Audit (${rawEvidences.length})` },
                { id: "sources", label: "Connected Sources" },
                { id: "certificates", label: "Certificates" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onRecalculate}
            disabled={isRecalculating}
            className="text-xs h-8"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 ${isRecalculating ? "animate-spin" : ""}`}
            />
            {isRecalculating ? "Recalculating..." : "Recalculate"}
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {activeTab === "evidence" && (
            <div className="space-y-4">
              {rawEvidences.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-semibold text-muted-foreground">Source:</span>
                    {availableSources.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setEvidenceFilter(src)}
                        className={`px-2.5 py-1 rounded-lg font-semibold uppercase text-[10px] ${
                          evidenceFilter === src
                            ? "bg-blue-600 text-white"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {src.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setEvidenceSort(evidenceSort === "confidence" ? "name" : "confidence")
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-muted-foreground font-semibold text-[11px] hover:text-foreground"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    Sort: {evidenceSort === "confidence" ? "Confidence" : "Repository"}
                  </button>
                </div>
              )}

              {filteredEvidences.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-border text-center space-y-3">
                  <p className="text-sm font-semibold text-foreground">
                    No Verified Evidence Extracted Yet
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Connect your GitHub repositories or update your active resume, then click Recalculate to generate verified technical evidence.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <Link href="/dashboard/connected-accounts">
                      <Button variant="outline" size="sm" className="text-xs">
                        Connect Accounts
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onClose();
                        onOpenResumeModal();
                      }}
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Update Resume
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredEvidences.map((ev) => {
                    const confPct =
                      ev.confidence <= 1
                        ? Math.round(ev.confidence * 100)
                        : Math.round(ev.confidence);
                    return (
                      <div
                        key={ev.id}
                        className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-blue-400 truncate">
                              {ev.repositoryName}
                            </span>
                            {ev.skill && (
                              <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-semibold text-muted-foreground">
                                {ev.skill}
                              </span>
                            )}
                          </div>
                          <Badge variant="emerald" size="sm" className="text-[10px] tabular-nums">
                            {confPct}% {careerDNA?.scoringVersion === "evidence-v1" ? "of repository code" : "Confidence"}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{ev.reason}</p>
                        <div className="text-[10px] text-muted-foreground flex items-center justify-between pt-1">
                          <span>Source: {String(ev.source || "Verified")}</span>
                          <span>Type: {ev.type}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "sources" && (
            <div className="space-y-3">
              {sourceRows.map((row) => {
                const Icon = row.icon;
                const isAnalyzed = row.status === "ANALYZED" || row.status === "SYNCED";
                return (
                  <div
                    key={row.label}
                    className="p-4 rounded-xl bg-muted/30 border border-border/60 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{row.label}</p>
                        <p className="text-xs text-muted-foreground truncate">{row.detail}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {row.score !== null && (
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {Math.round(row.score)}%
                        </span>
                      )}
                      <Badge
                        variant={isAnalyzed ? "emerald" : "secondary"}
                        size="sm"
                        className="text-[10px]"
                      >
                        {row.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Link href="/dashboard/connected-accounts">
                  <Button variant="outline" size="sm" className="text-xs">
                    Manage Connected Accounts
                  </Button>
                </Link>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onOpenResumeModal();
                  }}
                  className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Update Resume
                </Button>
              </div>
            </div>
          )}

          {activeTab === "certificates" && (
            <CertificatesList onChanged={onCertificatesChanged} />
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Code2,
  FolderGit2,
  Briefcase,
  ShieldCheck,
  GraduationCap,
  Trophy,
  Compass,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Zap,
  Info,
  RefreshCw,
  FileText,
  AlertTriangle,
  Lock,
  CircleDot,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { CareerDNALockOverlay } from "@/components/career-dna/CareerDNALockOverlay";
import { CompactDNAHelix } from "@/components/career-dna/CompactDNAHelix";
import { DimensionDetailModal } from "@/components/career-dna/DimensionDetailModal";
import { FullCareerDNAModal } from "@/components/career-dna/FullCareerDNAModal";
import {
  buildCareerDNADimensions,
  buildCareerDNANextSteps,
  getCareerDNAScoreRating,
  CareerDNADimensionCardData,
  CareerDNADimensionId,
  CareerDNANextStep,
} from "@/components/career-dna/career-dna-dimensions";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getClientAuthHeaders } from "@/lib/auth-client";
import { canAccessStudentFeatures } from "@/lib/student-access-policy";
import {
  CareerDNA,
  CertificateDNA,
  CertificateRecord,
  CodeforcesConnection,
  DocumentRecord,
  GitHubConnection,
  HuggingFaceConnectionRecord,
  LeetCodeConnection,
  ResumeRecord,
  StudentProfile,
} from "@/types";

const UpdateResumeModal = dynamic(
  () =>
    import("@/components/career-dna/UpdateResumeModal").then(
      (m) => m.UpdateResumeModal
    ),
  { ssr: false }
);

const DIMENSION_ICONS: Record<
  CareerDNADimensionId,
  React.ComponentType<{ className?: string }>
> = {
  skills: Code2,
  projects: FolderGit2,
  experience: Briefcase,
  strengths: ShieldCheck,
  education: GraduationCap,
  achievements: Trophy,
  goals: Compass,
};

export default function CareerDNAPage() {
  const router = useRouter();
  const { user, isDemo, updateStudentProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [careerDNA, setCareerDNA] = useState<Partial<CareerDNA> | null>(null);
  const [githubConn, setGithubConn] = useState<GitHubConnection | null>(null);
  const [codeforcesConn, setCodeforcesConn] = useState<CodeforcesConnection | null>(null);
  const [leetcodeConn, setLeetcodeConn] = useState<LeetCodeConnection | null>(null);
  const [huggingfaceConn, setHuggingfaceConn] =
    useState<HuggingFaceConnectionRecord | null>(null);
  const [activeResume, setActiveResume] = useState<ResumeRecord | null>(null);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [certificateDNA, setCertificateDNA] = useState<CertificateDNA | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showScoreInfo, setShowScoreInfo] = useState(false);

  // Interactive modal states
  const [selectedDimensionId, setSelectedDimensionId] =
    useState<CareerDNADimensionId | null>(null);
  const [isFullModalOpen, setIsFullModalOpen] = useState(false);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);

  const fetchAllCareerDNAData = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) return;
      setFetchError(null);
      const headers = getClientAuthHeaders();
      const uid = encodeURIComponent(user.id);

      try {
        const [dnaRes, resRes, certsRes, docsRes] = await Promise.all([
          fetch(`/api/student/career-dna?userId=${uid}`, { headers, signal }),
          fetch(`/api/resume/current?userId=${uid}`, { headers, signal }),
          fetch(`/api/certificates?userId=${uid}`, { headers, signal }),
          fetch(`/api/documents?userId=${uid}`, { headers, signal }),
        ]);

        if (dnaRes.ok) {
          const data = await dnaRes.json();
          setCareerDNA(data.careerDNA ?? null);
          setGithubConn(data.githubConnection ?? null);
          setCodeforcesConn(data.codeforcesConnection ?? null);
          setLeetcodeConn(data.leetcodeConnection ?? null);
          setHuggingfaceConn(data.huggingfaceConnection ?? null);
        } else if (dnaRes.status >= 500) {
          setFetchError(
            "Career DNA data is temporarily unavailable. Please try again shortly."
          );
        }

        if (resRes.ok) {
          const resData = await resRes.json();
          setActiveResume(resData.activeResume ?? null);
        }

        if (certsRes.ok) {
          const certsData = await certsRes.json();
          setCertificates(Array.isArray(certsData.certificates) ? certsData.certificates : []);
          setCertificateDNA(certsData.certificateDNA ?? null);
        }

        if (docsRes.ok) {
          const docsData = await docsRes.json();
          setDocuments(Array.isArray(docsData.documents) ? docsData.documents : []);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setFetchError("Unable to load Career DNA right now. Please retry.");
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetchAllCareerDNAData(controller.signal);
    return () => controller.abort();
  }, [user, fetchAllCareerDNAData]);

  const handleRefreshDNA = async () => {
    if (!user) return;
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/student/career-dna", {
        method: "POST",
        headers: getClientAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ userId: user.id }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.careerDNA) setCareerDNA(data.careerDNA);
        if (data.githubConnection) setGithubConn(data.githubConnection);
        if (data.codeforcesConnection) setCodeforcesConn(data.codeforcesConnection);
        if (data.leetcodeConnection) setLeetcodeConn(data.leetcodeConnection);
        if (data.huggingfaceConnection) setHuggingfaceConn(data.huggingfaceConnection);
        success("Career DNA recalculated successfully!");
        await fetchAllCareerDNAData();
      } else {
        toastError("Failed to recalculate Career DNA.");
      }
    } catch {
      toastError("Error recalculating Career DNA.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleUpdateGoals = async (updates: Partial<StudentProfile>) => {
    const saved = await updateStudentProfile(updates);
    if (saved) success("Career goals updated!");
    else toastError("Could not save your career goals. Please try again.");
    return saved;
  };

  const handleNextStepClick = (step: CareerDNANextStep) => {
    if (step.actionType === "navigate" && step.href) {
      router.push(step.href);
      return;
    }
    if (step.actionType === "update-resume") {
      setIsResumeModalOpen(true);
      return;
    }
    if (step.actionType === "recalculate") {
      handleRefreshDNA();
      return;
    }
    setSelectedDimensionId(step.dimensionId);
  };

  const hasFeatureAccess = canAccessStudentFeatures(user);
  const isLocked = !hasFeatureAccess;

  const overallScore =
    typeof careerDNA?.overallScore === "number" && (isDemo || careerDNA.analysisConfidence) ? Math.round(careerDNA.overallScore) : null;
  const scoreRating = getCareerDNAScoreRating(overallScore);

  const dimensionInput = useMemo(
    () => ({
      user,
      careerDNA,
      githubConnection: githubConn,
      codeforcesConnection: codeforcesConn,
      leetcodeConnection: leetcodeConn,
      huggingfaceConnection: huggingfaceConn,
      activeResume,
      certificates,
      certificateDNA,
      documents,
    }),
    [
      user,
      careerDNA,
      githubConn,
      codeforcesConn,
      leetcodeConn,
      huggingfaceConn,
      activeResume,
      certificates,
      certificateDNA,
      documents,
    ]
  );

  const dimensions = useMemo<CareerDNADimensionCardData[]>(
    () => buildCareerDNADimensions(dimensionInput),
    [dimensionInput]
  );

  const nextSteps = useMemo<CareerDNANextStep[]>(
    () => buildCareerDNANextSteps(dimensionInput, dimensions),
    [dimensionInput, dimensions]
  );

  const selectedDimension = useMemo(
    () => dimensions.find((d) => d.id === selectedDimensionId) || null,
    [dimensions, selectedDimensionId]
  );

  return (
    <RoleGuard allowedRole="student">
      <div className="space-y-6 max-w-6xl mx-auto min-w-0">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                Career DNA
              </h1>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                Your Professional Identity
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 max-w-2xl leading-relaxed">
              A dynamic, evidence-backed profile of your skills, projects, experience, and strengths — and discover where your career can go next.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isLocked ? (
              <Badge variant="rose" size="sm" className="text-xs font-semibold">
                <Lock className="w-3 h-3 mr-1" />
                Verification Required
              </Badge>
            ) : careerDNA?.updatedAt ? (
              <span className="text-[11px] text-muted-foreground px-2.5 py-1 rounded-full border border-border/70 bg-card">
                {isRefreshing
                  ? "Analyzing..."
                  : `Analyzed ${new Date(careerDNA.updatedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`}
              </span>
            ) : null}

            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshDNA}
              disabled={isRefreshing || isLocked}
              title={isLocked ? "Complete verification to recalculate" : undefined}
              className="text-xs h-8"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Recalculate
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => !isLocked && setIsResumeModalOpen(true)}
              disabled={isLocked}
              title={isLocked ? "Complete verification to update resume" : undefined}
              className="text-xs h-8"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              Update Resume
            </Button>
          </div>
        </div>

        {/* Graceful API Error Banner */}
        {fetchError && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{fetchError}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchAllCareerDNAData()}
              className="text-xs h-7 px-2.5 border-amber-500/30"
            >
              <RefreshCw className="w-3 h-3 mr-1" /> Retry
            </Button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-6 animate-pulse" aria-busy="true">
            <div className="h-36 rounded-2xl bg-card border border-border/70" />
            <div className="space-y-3">
              <div className="h-6 w-56 rounded bg-muted" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="xl:col-span-3 h-32 rounded-2xl bg-card border border-border/70"
                  />
                ))}
                {[4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="xl:col-span-4 h-32 rounded-2xl bg-card border border-border/70"
                  />
                ))}
              </div>
            </div>
            <div className="h-32 rounded-2xl bg-card border border-border/70" />
          </div>
        ) : (
          <div className="relative rounded-2xl">
            <div
              className={
                isLocked
                  ? "filter blur-[8px] opacity-35 pointer-events-none select-none transition-all duration-300 space-y-6"
                  : "space-y-6"
              }
              aria-hidden={isLocked}
            >
              {/* TOP HERO CARD: YOUR CAREER DNA */}
              <section
                aria-label="Your Career DNA Summary"
                className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
                  {/* Left Narrative */}
                  <div className="lg:col-span-4 space-y-1.5 min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                      Your Career DNA
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      A summary of your profile, submitted work and verified records.
                    </p>
                  </div>

                  {/* Center Restrained DNA Helix */}
                  <div className="lg:col-span-5 flex items-center justify-center min-w-0">
                    <CompactDNAHelix />
                  </div>

                  {/* Right Compact Score Summary */}
                  <div className="lg:col-span-3 space-y-2.5 min-w-0 relative">
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground font-medium">
                      <span>Career DNA Score</span>
                      {isDemo && (
                        <button
                          type="button"
                          onClick={() => setShowScoreInfo((prev) => !prev)}
                          aria-label="How Career DNA Score is calculated"
                          aria-expanded={showScoreInfo}
                          className="text-muted-foreground hover:text-foreground transition-colors rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {isDemo && showScoreInfo && (
                      <div className="p-3 rounded-xl bg-muted/95 border border-border text-[11px] text-muted-foreground leading-relaxed shadow-lg">
                        Calculated deterministically from verified code repositories, active resume evidence, skills confidence, internship credentials, and verified academic records.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight tabular-nums">
                        {overallScore !== null ? `${overallScore}%` : "—"}
                      </span>
                      <Badge
                        variant={scoreRating.variant}
                        size="sm"
                        className="font-semibold text-xs px-2.5 py-0.5"
                      >
                        {scoreRating.label}
                      </Badge>
                    </div>

                    <div
                      className="h-2.5 w-full rounded-full bg-muted overflow-hidden"
                      role="progressbar"
                      aria-valuenow={overallScore ?? 0}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Career DNA Score progress"
                    >
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${overallScore ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* MIDDLE SECTION: CAREER DNA DIMENSIONS */}
              <section aria-label="Career DNA Dimensions" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                      Career DNA Dimensions
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                      Explore each dimension, view your evidence, and take actions to strengthen your profile.
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsFullModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm px-4 py-2 rounded-xl shrink-0 self-start sm:self-auto"
                  >
                    View Full Career DNA
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>

                {/* 4 top-row + 3 second-row symmetric layout on desktop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3.5 sm:gap-4">
                  {dimensions.map((dim, index) => {
                    const Icon = DIMENSION_ICONS[dim.id];
                    const spanClass = index < 4 ? "xl:col-span-3" : "xl:col-span-4";

                    return (
                      <button
                        key={dim.id}
                        type="button"
                        onClick={() => setSelectedDimensionId(dim.id)}
                        className={`${spanClass} group text-left rounded-2xl border border-border/80 bg-card hover:border-blue-500/45 hover:bg-card/95 p-4 sm:p-5 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/40 min-w-0 flex flex-col justify-between gap-3.5`}
                      >
                        {/* Top Header & Progress Bar */}
                        <div className="space-y-3 w-full min-w-0">
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-blue-500/12 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="font-semibold text-sm text-foreground truncate">
                                {dim.title}
                              </span>
                            </div>

                            <span
                              className={`text-sm font-bold tabular-nums shrink-0 ${
                                dim.score !== null
                                  ? "text-foreground"
                                  : "text-xs font-medium text-muted-foreground"
                              }`}
                            >
                              {dim.scoreLabel}
                            </span>
                          </div>

                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all duration-500"
                              style={{ width: `${dim.score ?? 0}%` }}
                            />
                          </div>
                        </div>

                        {/* Status Lines + Chevron */}
                        <div className="flex items-center justify-between gap-2 w-full min-w-0 pt-0.5">
                          <div className="space-y-1.5 min-w-0">
                            {dim.statusLines.map((line, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-2 text-xs text-muted-foreground min-w-0"
                              >
                                {line.tone === "verified" ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                ) : line.tone === "info" ? (
                                  <CircleDot className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5 text-muted-foreground/75 shrink-0" />
                                )}
                                <span className="truncate">{line.text}</span>
                              </div>
                            ))}
                          </div>

                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* BOTTOM SECTION: NEXT STEPS TO IMPROVE YOUR CAREER DNA */}
              <section
                aria-label="Next Steps to Improve Your Career DNA"
                className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-blue-500 shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold text-foreground">
                    Next Steps to Improve Your Career DNA
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {nextSteps.map((step) => {
                    const StepIcon = DIMENSION_ICONS[step.dimensionId];
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => handleNextStepClick(step)}
                        className="group text-left rounded-xl border border-border/75 bg-muted/25 hover:bg-muted/45 hover:border-blue-500/40 p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/40 min-w-0"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-blue-500/12 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                            <StepIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                              {step.title}
                            </p>
                            <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1">
                              {step.subtitle}
                            </p>
                          </div>
                        </div>

                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {isLocked && <CareerDNALockOverlay className="rounded-2xl" />}
          </div>
        )}

        {/* Dimension Detail Modal */}
        <DimensionDetailModal
          dimension={selectedDimension}
          onClose={() => setSelectedDimensionId(null)}
          user={user}
          careerDNA={careerDNA}
          githubConnection={githubConn}
          codeforcesConnection={codeforcesConn}
          leetcodeConnection={leetcodeConn}
          huggingfaceConnection={huggingfaceConn}
          activeResume={activeResume}
          certificates={certificates}
          certificateDNA={certificateDNA}
          documents={documents}
          onOpenResumeModal={() => setIsResumeModalOpen(true)}
          onRecalculate={handleRefreshDNA}
          isRecalculating={isRefreshing}
          onUpdateGoals={handleUpdateGoals}
          onCertificatesChanged={() => fetchAllCareerDNAData()}
        />

        {/* Full Career DNA Evidence & Sources Modal */}
        <FullCareerDNAModal
          isOpen={isFullModalOpen}
          onClose={() => setIsFullModalOpen(false)}
          careerDNA={careerDNA}
          githubConnection={githubConn}
          codeforcesConnection={codeforcesConn}
          leetcodeConnection={leetcodeConn}
          huggingfaceConnection={huggingfaceConn}
          activeResume={activeResume}
          onCertificatesChanged={() => fetchAllCareerDNAData()}
          onOpenResumeModal={() => setIsResumeModalOpen(true)}
          onRecalculate={handleRefreshDNA}
          isRecalculating={isRefreshing}
        />

        {/* Update Resume Modal */}
        <UpdateResumeModal
          isOpen={isResumeModalOpen}
          onClose={() => setIsResumeModalOpen(false)}
          onSuccess={() => fetchAllCareerDNAData()}
          currentResumeName={activeResume?.fileName}
          lastUpdatedDate={activeResume?.uploadedAt}
        />
      </div>
    </RoleGuard>
  );
}

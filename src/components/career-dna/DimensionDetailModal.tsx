"use client";

import { careerAvailability, type CareerGoals } from "@/lib/career-goals";
import { isDemoAccount } from "@/lib/demo-accounts";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Code2,
  FolderGit2,
  Briefcase,
  ShieldCheck,
  GraduationCap,
  Trophy,
  Compass,
  CheckCircle2,
  ExternalLink,
  AlertTriangle,
  FileText,
  RefreshCw,
  Github,
  ArrowUpRight,
  Save,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  CareerDNA,
  CareerDNAScoreDimensions,
  CertificateDNA,
  CertificateRecord,
  CodeforcesConnection,
  DocumentRecord,
  GitHubConnection,
  HuggingFaceConnectionRecord,
  LeetCodeConnection,
  ResumeRecord,
  StudentProfile,
  User,
} from "@/types";
import { isStudentVerified } from "@/lib/student-access-policy";
import { CertificatesList } from "./CertificatesList";
import {
  CareerDNADimensionCardData,
  CareerDNADimensionId,
} from "./career-dna-dimensions";

interface DimensionDetailModalProps {
  dimension: CareerDNADimensionCardData | null;
  onClose: () => void;
  user?: User | null;
  careerDNA?: Partial<CareerDNA> | null;
  githubConnection?: GitHubConnection | null;
  codeforcesConnection?: CodeforcesConnection | null;
  leetcodeConnection?: LeetCodeConnection | null;
  huggingfaceConnection?: HuggingFaceConnectionRecord | null;
  activeResume?: ResumeRecord | null;
  certificates?: CertificateRecord[];
  certificateDNA?: CertificateDNA | null;
  documents?: DocumentRecord[];
  onOpenResumeModal: () => void;
  onRecalculate: () => void;
  isRecalculating: boolean;
  onUpdateGoals?: (updates: Partial<StudentProfile>) => Promise<boolean>;
  onCertificatesChanged?: () => void;
}

const DIMENSION_ICONS: Record<CareerDNADimensionId, React.ComponentType<{ className?: string }>> = {
  skills: Code2,
  projects: FolderGit2,
  experience: Briefcase,
  strengths: ShieldCheck,
  education: GraduationCap,
  achievements: Trophy,
  goals: Compass,
};

const DIMENSION_LABELS: Record<keyof CareerDNAScoreDimensions, string> = {
  technicalDepth: "Technical Depth",
  technicalBreadth: "Technical Breadth",
  projectComplexity: "Project Complexity",
  engineeringQuality: "Engineering Quality",
  problemSolving: "Problem Solving",
  projectCompleteness: "Project Completeness",
  consistency: "Commit & Build Consistency",
};

const AVAILABILITY_OPTIONS: StudentProfile["status"][] = [
  "Open to Summer 2026 Internships",
  "Actively Interviewing",
  "Looking for Part-time",
  "Not Looking",
];

export function DimensionDetailModal({
  dimension,
  onClose,
  user,
  careerDNA,
  githubConnection,
  codeforcesConnection,
  leetcodeConnection,
  huggingfaceConnection,
  activeResume,
  certificates = [],
  documents = [],
  onOpenResumeModal,
  onRecalculate,
  isRecalculating,
  onUpdateGoals,
  onCertificatesChanged,
}: DimensionDetailModalProps) {
  const student = user as StudentProfile | undefined;

  const demo = isDemoAccount(student?.id);
  const savedRole = demo ? student?.headline || "" : student?.careerGoals?.targetRole || "";
  const savedFocus = demo ? student?.specialization || "" : student?.careerGoals?.focus || "";
  const savedStatus = demo
    ? student?.status || "Open to Summer 2026 Internships"
    : student?.careerGoals?.availability || "";
  const [headlineInput, setHeadlineInput] = useState(savedRole);
  const [specializationInput, setSpecializationInput] = useState(savedFocus);
  const [statusInput, setStatusInput] = useState<string>(savedStatus);
  const [savingGoals, setSavingGoals] = useState(false);
  const [goalsSavedFeedback, setGoalsSavedFeedback] = useState(false);

  useEffect(() => {
    setHeadlineInput(savedRole);
    setSpecializationInput(savedFocus);
    setStatusInput(savedStatus);
  }, [dimension?.id, student?.id, savedRole, savedFocus, savedStatus]);

  useEffect(() => {
    if (!goalsSavedFeedback) return;
    const timer = setTimeout(() => setGoalsSavedFeedback(false), 2500);
    return () => clearTimeout(timer);
  }, [goalsSavedFeedback]);

  useEffect(() => {
    if (!dimension) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dimension, onClose]);

  if (!dimension) return null;

  const Icon = DIMENSION_ICONS[dimension.id];

  const badgeVariant: "emerald" | "blue" | "secondary" =
    dimension.verificationLevel === "verified"
      ? "emerald"
      : dimension.verificationLevel === "mixed"
      ? "blue"
      : "secondary";

  const verifiedDocs = documents.filter(
    (d) =>
      (d.verificationStatus === "VERIFIED" ||
        d.verificationStatus === "AUTO_VERIFIED") &&
      d.expiryStatus !== "EXPIRED"
  );

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateGoals || savingGoals) return;
    setSavingGoals(true);
    setGoalsSavedFeedback(false);
    try {
      const saved = await onUpdateGoals(demo ? {
        headline: headlineInput.trim(),
        specialization: specializationInput.trim(),
        status: statusInput as StudentProfile["status"],
      } : {
        careerGoals: {
          targetRole: headlineInput.trim(),
          focus: specializationInput.trim(),
          availability: statusInput as CareerGoals["availability"],
        },
      });
      setGoalsSavedFeedback(saved);
    } finally {
      setSavingGoals(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dimension-modal-title"
    >
      <div className="bg-card border border-border rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-border/70">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-500 shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="dimension-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  {dimension.title}
                </h2>
                <Badge variant={badgeVariant} size="sm" className="text-[11px]">
                  {dimension.verificationBadgeLabel}
                </Badge>
                {dimension.score !== null && (
                  <span className="text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full tabular-nums">
                    {dimension.score}%
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {dimension.summary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dimension details"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* 1. SKILLS DETAIL */}
          {dimension.id === "skills" && (() => {
            const verifiedSkills = Array.isArray(careerDNA?.topSkills)
              ? careerDNA.topSkills
              : [];
            const verifiedSet = new Set(
              verifiedSkills.map((s) => s.name.trim().toLowerCase())
            );
            const selfReportedSkills = (student?.skills || []).filter(
              (s) => !verifiedSet.has(s.trim().toLowerCase())
            );

            return (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {demo ? "Verified Technical Skills" : "Skills with evidence"} ({verifiedSkills.length})
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      Backed by GitHub &amp; evidence analysis
                    </span>
                  </div>

                  {verifiedSkills.length === 0 ? (
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground">
                      No code-verified skills detected yet. Connect GitHub or recalculate your Career DNA to extract verified evidence.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {verifiedSkills.map((sk) => (
                        <div
                          key={sk.name}
                          className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">
                              {sk.name}
                            </span>
                            <span className="font-bold text-blue-400 tabular-nums">
                              {sk.score}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${Math.min(100, sk.score)}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {sk.evidenceCount} {demo ? "verified " : ""}evidence source
                            {sk.evidenceCount === 1 ? "" : "s"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Self-Reported Skills ({selfReportedSkills.length})
                  </h3>
                  {selfReportedSkills.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No additional self-reported skills outside verified evidence.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selfReportedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-1 rounded-lg bg-muted/50 border border-border/70 text-xs text-foreground"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
                  <Link href="/dashboard/profile">
                    <Button variant="outline" size="sm" className="text-xs">
                      Manage Profile Skills
                    </Button>
                  </Link>
                  <Link href="/dashboard/connected-accounts">
                    <Button variant="primary" size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white">
                      <Github className="w-3.5 h-3.5 mr-1.5" />
                      Verify via GitHub
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* 2. PROJECTS DETAIL */}
          {dimension.id === "projects" && (() => {
            const verifiedProjects = Array.isArray(careerDNA?.featuredProjects)
              ? careerDNA.featuredProjects.filter(p => demo || p.id.startsWith("project_gh_"))
              : [];
            const profileProjects = Array.isArray(student?.projects)
              ? student.projects
              : [];

            return (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified GitHub Projects ({verifiedProjects.length})
                  </h3>
                  {verifiedProjects.length === 0 ? (
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground">
                      {githubConnection
                        ? `GitHub connected (@${githubConnection.githubUsername}). Click Recalculate to extract verified project intelligence.`
                        : "Connect your GitHub account to analyze repositories and verify your projects automatically."}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {verifiedProjects.map((proj) => (
                        <div
                          key={proj.id || proj.title}
                          className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-foreground">
                              {proj.title}
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge variant="emerald" size="sm" className="text-[10px]">
                                Verified Repo
                              </Badge>
                              {proj.githubUrl && (
                                <a
                                  href={proj.githubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-400 hover:underline inline-flex items-center gap-1"
                                >
                                  Repo <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {proj.description}
                          </p>
                          {proj.technologies && proj.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {proj.technologies.slice(0, 6).map((tech) => (
                                <span
                                  key={tech}
                                  className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-medium"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {profileProjects.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Profile Listed Projects ({profileProjects.length})
                    </h3>
                    <div className="space-y-2.5">
                      {profileProjects.map((proj) => (
                        <div
                          key={proj.id || proj.title}
                          className="p-3.5 rounded-xl bg-muted/20 border border-border/60 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs text-foreground">
                              {proj.title}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {proj.type || "Self-reported"}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {proj.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
                  <Link href="/dashboard/profile">
                    <Button variant="outline" size="sm" className="text-xs">
                      Manage Projects
                    </Button>
                  </Link>
                  <Link href="/dashboard/connected-accounts">
                    <Button variant="primary" size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white">
                      Sync GitHub Repositories
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* 3. EXPERIENCE DETAIL */}
          {dimension.id === "experience" && (() => {
            const resumeExperiences = activeResume?.resumeDNA?.experience || [];
            const internshipDocs = documents.filter(
              (d) => d.documentType === "INTERNSHIP_CERTIFICATE"
            );

            return (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified Internship Documents ({verifiedDocs.filter((d) => d.documentType === "INTERNSHIP_CERTIFICATE").length})
                  </h3>
                  {internshipDocs.length === 0 ? (
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground">
                      No internship verification documents uploaded yet. Upload your completion letter in Student Documents to verify your work experience.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {internshipDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3.5 rounded-xl bg-muted/30 border border-border/60 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {doc.fileName}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge
                            variant={
                              doc.verificationStatus === "VERIFIED" ||
                              doc.verificationStatus === "AUTO_VERIFIED"
                                ? "emerald"
                                : "secondary"
                            }
                            size="sm"
                            className="text-[10px] shrink-0"
                          >
                            {doc.verificationStatus}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Resume Work &amp; Internship History ({resumeExperiences.length})
                  </h3>
                  {resumeExperiences.length === 0 ? (
                    <div className="p-4 rounded-xl bg-muted/20 border border-border/60 text-xs text-muted-foreground">
                      {activeResume
                        ? "No work experience sections were parsed from your active resume."
                        : "Upload your resume to extract work experience and internships automatically."}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {resumeExperiences.map((exp, idx) => (
                        <div
                          key={`${exp.organization}-${idx}`}
                          className="p-4 rounded-xl bg-muted/25 border border-border/60 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="font-semibold text-sm text-foreground">
                                {exp.role}
                              </h4>
                              <p className="text-xs text-blue-400 font-medium">
                                {exp.organization}
                              </p>
                            </div>
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {exp.duration}
                            </span>
                          </div>
                          {exp.achievements && exp.achievements.length > 0 && (
                            <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                              {exp.achievements.slice(0, 3).map((ach, i) => (
                                <li key={i}>{ach}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onClose();
                      onOpenResumeModal();
                    }}
                    className="text-xs"
                  >
                    <FileText className="w-3.5 h-3.5 mr-1.5" />
                    Update Resume
                  </Button>
                  <Link href="/dashboard/documents">
                    <Button variant="primary" size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white">
                      Upload Internship Proof
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* 4. STRENGTHS DETAIL */}
          {dimension.id === "strengths" && (() => {
            const dims = careerDNA?.dimensions;
            const explanations = careerDNA?.dimensionExplanations;
            const gaps = careerDNA?.skillGaps || [];

            return (
              <div className="space-y-6">
                {careerDNA?.summary && (
                  <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs sm:text-sm text-foreground leading-relaxed">
                    {careerDNA.summary}
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Capability Breakdown
                  </h3>
                  {!dims ? (
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground">
                      Detailed engineering strength scores will appear once Career DNA analysis runs.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(Object.keys(DIMENSION_LABELS) as Array<keyof CareerDNAScoreDimensions>).map(
                        (key) => {
                          const val = dims[key];
                          if (typeof val !== "number") return null;
                          return (
                            <div
                              key={key}
                              className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-foreground">
                                  {DIMENSION_LABELS[key]}
                                </span>
                                <span className="font-bold text-blue-400 tabular-nums">
                                  {Math.round(val)}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 rounded-full"
                                  style={{ width: `${Math.min(100, Math.round(val))}%` }}
                                />
                              </div>
                              {explanations?.[key] && (
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                  {explanations[key]}
                                </p>
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>

                {gaps.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Identified Growth Areas
                    </h3>
                    <div className="space-y-2">
                      {gaps.map((gap, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300"
                        >
                          {gap}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onRecalculate}
                    disabled={isRecalculating}
                    className="text-xs"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 mr-1.5 ${isRecalculating ? "animate-spin" : ""}`}
                    />
                    {isRecalculating ? "Recalculating..." : "Recalculate Strengths"}
                  </Button>
                </div>
              </div>
            );
          })()}

          {/* 5. EDUCATION DETAIL */}
          {dimension.id === "education" && (() => {
            const academicDocs = documents.filter(
              (d) =>
                d.documentType === "DEGREE_CERTIFICATE" ||
                d.documentType === "MARKSHEET" ||
                d.documentType === "COLLEGE_ID"
            );
            const verifiedAccount = isStudentVerified(student);

            return (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-[11px] text-muted-foreground block">
                      University / Institution
                    </span>
                    <span className="font-semibold text-foreground text-sm mt-0.5 block">
                      {student?.university || "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-[11px] text-muted-foreground block">
                      Degree &amp; Branch
                    </span>
                    <span className="font-semibold text-foreground text-sm mt-0.5 block">
                      {student?.degree
                        ? `${student.degree}${student.branch ? ` • ${student.branch}` : ""}`
                        : "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-[11px] text-muted-foreground block">
                      Graduation Year
                    </span>
                    <span className="font-semibold text-foreground text-sm mt-0.5 block">
                      {student?.graduationYear || "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-[11px] text-muted-foreground block">
                      CGPA / Standing
                    </span>
                    <span className="font-semibold text-foreground text-sm mt-0.5 block">
                      {student?.cgpa || "Not specified"}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-muted/20 border border-border/60 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        verifiedAccount ? "text-emerald-500" : "text-muted-foreground"
                      }`}
                    />
                    <div>
                      <p className="font-semibold text-foreground">
                        Student Verification Status
                      </p>
                      <p className="text-muted-foreground text-[11px]">
                        {verifiedAccount
                          ? "Enrollment & identity approved by verification workflow"
                          : "Submit student ID or academic records to verify"}
                      </p>
                    </div>
                  </div>
                  <Badge variant={verifiedAccount ? "emerald" : "secondary"} size="sm">
                    {verifiedAccount ? "Verified" : "Unverified"}
                  </Badge>
                </div>

                {academicDocs.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Submitted Academic Documents
                    </h3>
                    {academicDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl bg-muted/25 border border-border/60 flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-foreground truncate">
                          {doc.fileName}
                        </span>
                        <Badge
                          variant={
                            doc.verificationStatus === "VERIFIED" ||
                            doc.verificationStatus === "AUTO_VERIFIED"
                              ? "emerald"
                              : "secondary"
                          }
                          size="sm"
                          className="text-[10px]"
                        >
                          {doc.verificationStatus}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
                  <Link href="/dashboard/profile">
                    <Button variant="outline" size="sm" className="text-xs">
                      Edit Academic Profile
                    </Button>
                  </Link>
                  <Link href="/dashboard/documents">
                    <Button variant="primary" size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white">
                      View Academic Documents
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* 6. ACHIEVEMENTS DETAIL */}
          {dimension.id === "achievements" && (
            <div className="space-y-6">
              {(codeforcesConnection || leetcodeConnection || huggingfaceConnection) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {codeforcesConnection && (
                    <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">
                        Codeforces
                      </span>
                      <span className="font-bold text-foreground block">
                        {codeforcesConnection.rank} ({codeforcesConnection.rating})
                      </span>
                      <span className="text-[11px] text-emerald-500">
                        {codeforcesConnection.solvedProblemsCount} problems solved
                      </span>
                    </div>
                  )}
                  {leetcodeConnection && (
                    <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">
                        LeetCode
                      </span>
                      <span className="font-bold text-foreground block">
                        {leetcodeConnection.totalProblemsSolved} solved
                      </span>
                      <span className="text-[11px] text-emerald-500">
                        Rating {leetcodeConnection.contestRating}
                      </span>
                    </div>
                  )}
                  {huggingfaceConnection && (
                    <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-1">
                      <span className="text-[11px] text-muted-foreground block">
                        Hugging Face
                      </span>
                      <span className="font-bold text-foreground block">
                        {huggingfaceConnection.modelsCount} models • {huggingfaceConnection.spacesCount} spaces
                      </span>
                      <span className="text-[11px] text-emerald-500">
                        @{huggingfaceConnection.username}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <CertificatesList onChanged={onCertificatesChanged} />

              {student?.certifications && student.certifications.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-border/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Profile Listed Certifications ({student.certifications.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {student.certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-3 rounded-xl bg-muted/25 border border-border/60 text-xs space-y-1"
                      >
                        <p className="font-semibold text-foreground">{cert.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {cert.issuingOrganization} • {cert.issueDate}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 7. CAREER GOALS DETAIL */}
          {dimension.id === "goals" && (() => {
            const directions = careerDNA?.potentialCareerDirections || [];
            return (
              <div className="space-y-6">
                {directions.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-400">
                      Recommended Career Directions from Your Evidence
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {directions.map((dir) => (
                        <Badge key={dir} variant="blue" size="md" className="text-xs">
                          <ArrowUpRight className="w-3 h-3 mr-1" />
                          {dir}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <form onChange={() => setGoalsSavedFeedback(false)} onSubmit={handleSaveGoals} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="career-goal-headline"
                      className="text-xs font-semibold text-foreground block"
                    >
                      {demo ? "Target Role / Professional Headline" : "Target Role"}
                    </label>
                    <input
                      id="career-goal-headline"
                      maxLength={demo ? undefined : 160}
                      type="text"
                      value={headlineInput}
                      onChange={(e) => setHeadlineInput(e.target.value)}
                      placeholder="e.g. Full-Stack Software Engineer | Distributed Systems"
                      className="w-full rounded-xl bg-background border border-border px-3.5 py-2.5 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="career-goal-spec"
                        className="text-xs font-semibold text-foreground block"
                      >
                        Focus Specialization
                      </label>
                      <input
                        id="career-goal-spec"
                      maxLength={demo ? undefined : 160}
                        type="text"
                        value={specializationInput}
                        onChange={(e) => setSpecializationInput(e.target.value)}
                        placeholder="e.g. Systems & Artificial Intelligence"
                        className="w-full rounded-xl bg-background border border-border px-3.5 py-2.5 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="career-goal-status"
                        className="text-xs font-semibold text-foreground block"
                      >
                        Current Career Availability
                      </label>
                      <select
                        id="career-goal-status"
                        value={statusInput}
                        onChange={(e) =>
                          setStatusInput(e.target.value)
                        }
                        className="w-full rounded-xl bg-background border border-border px-3.5 py-2.5 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      >
                        {!demo && <option value="">Select availability</option>}
                        {(demo ? AVAILABILITY_OPTIONS : careerAvailability).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                    <span className="text-[11px] text-muted-foreground">
                      {goalsSavedFeedback
                        ? "Career goals updated successfully."
                        : demo ? "Self-reported goals tailor drive recommendations."
                        : "Your target role, focus and availability each count for one third of completion."}
                    </span>
                    <Button
                      type="submit"
                      disabled={savingGoals}
                      variant="primary"
                      size="sm"
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      <Save className="w-3.5 h-3.5 mr-1.5" />
                      Save Career Goals
                    </Button>
                  </div>
                </form>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}


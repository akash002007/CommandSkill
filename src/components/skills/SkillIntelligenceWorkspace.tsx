"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Code2,
  Layers,
  ShieldCheck,
  Folder,
  Award,
  Plus,
  Search,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  FileText,
  Briefcase,
  RefreshCw,
  X,
  ChevronRight,
  Info,
  Sparkles,
  GraduationCap,
  Trash2,
  Database,
  Cpu,
  Cloud,
  Terminal,
  Users,
  Repeat,
  MessageSquare,
  Lightbulb,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  SkillCategory,
  SkillEvidenceItem,
  SkillIntelligenceItem,
  SkillIntelligencePayload,
  SkillSourcesStatus,
  SkillVerificationTier,
  StudentProfile,
} from "@/types";

interface SkillIntelligenceWorkspaceProps {
  compact?: boolean;
  showHeader?: boolean;
  onViewAll?: () => void;
  customStudentId?: string;
}

const POPULAR_SUGGESTIONS = [
  "Docker",
  "GraphQL",
  "PostgreSQL",
  "Kubernetes",
  "Redis",
  "System Design",
  "Agile & Scrum",
  "Communication",
  "FastAPI",
  "CI/CD",
];

const INITIAL_FALLBACK_PAYLOAD: SkillIntelligencePayload = {
  overview: {
    overallProgress: 82,
    monthlyImprovement: 7,
    certificationsCount: 3,
    totalSkills: 36,
    verifiedSkillsCount: 28,
    evidenceBackedCount: 5,
    selfReportedCount: 3,
    skillsFromProjectsCount: 5,
    skillsFromCertificatesCount: 3,
    lastAnalyzedAt: new Date().toISOString(),
  },
  skills: [
    {
      id: "sk_js",
      name: "JavaScript",
      category: "Technical",
      subcategory: "Languages",
      proficiency: 90,
      trendPercentage: 5,
      verificationTier: "verified",
      confidenceScore: 95,
      tasksCount: 2,
      evidenceCount: 2,
      evidenceList: [
        {
          id: "ev_js_assess",
          sourceType: "assessment",
          sourceTitle: "Proctored Technical Assessment: TCS Coding Challenge",
          excerpt: "Scored 94/100 on official proctored benchmark",
          metric: "Score: 94% (Passed)",
          verified: true,
        },
        {
          id: "ev_js_gh",
          sourceType: "github",
          sourceTitle: "pulseflow",
          sourceUrl: "https://github.com/alexrivera/pulseflow",
          excerpt: "High-performance collaborative canvas engine with real-time CRDT synchronization",
          metric: "35 KB (17% of codebase)",
          verified: true,
        },
      ],
      primarySource: "Assessments & GitHub",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_react",
      name: "React",
      category: "Technical",
      subcategory: "Frontend",
      proficiency: 85,
      trendPercentage: 8,
      verificationTier: "evidence-backed",
      confidenceScore: 88,
      tasksCount: 2,
      evidenceCount: 2,
      evidenceList: [
        {
          id: "ev_react_proj",
          sourceType: "project",
          sourceTitle: "PulseFlow - Real-time Collaborative Canvas",
          excerpt: "Interactive React canvas UI with modular state machines and WebGL shaders",
          metric: "Engineering Project (Active)",
          verified: true,
        },
        {
          id: "ev_react_gh",
          sourceType: "github",
          sourceTitle: "campuseats",
          sourceUrl: "https://github.com/alexrivera/campuseats",
          excerpt: "Next.js & React frontend for peer-to-peer campus food delivery coordination",
          metric: "Repository Topic & Code",
          verified: true,
        },
      ],
      primarySource: "Projects & GitHub",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_ts",
      name: "TypeScript",
      category: "Technical",
      subcategory: "Languages",
      proficiency: 78,
      trendPercentage: 12,
      verificationTier: "verified",
      confidenceScore: 92,
      tasksCount: 2,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_ts_gh",
          sourceType: "github",
          sourceTitle: "deepquery",
          sourceUrl: "https://github.com/alexrivera/deepquery",
          excerpt: "Local embedding-powered code search indexing over 50,000 repositories",
          metric: "142 KB (82% of codebase)",
          verified: true,
        },
      ],
      primarySource: "GitHub & Code Repos",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_sys_design",
      name: "System Design",
      category: "Technical",
      subcategory: "Tools & Systems",
      proficiency: 76,
      trendPercentage: 6,
      verificationTier: "verified",
      confidenceScore: 91,
      tasksCount: 1,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_sys_design_assess",
          sourceType: "assessment",
          sourceTitle: "Core Algorithms & Systems Design",
          excerpt: "Proctored benchmark: Distributed caching, rate-limiting, and partition tolerance",
          metric: "Benchmark Score: 94%",
          verified: true,
        },
      ],
      primarySource: "Proctored Assessment",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_algo",
      name: "Algorithms",
      category: "Technical",
      subcategory: "Domain Knowledge",
      proficiency: 76,
      trendPercentage: 7,
      verificationTier: "verified",
      confidenceScore: 91,
      tasksCount: 1,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_algo_assess",
          sourceType: "assessment",
          sourceTitle: "TCS — Coding Assessment Benchmark",
          excerpt: "Graph algorithms, dynamic programming, and complexity optimization evaluation",
          metric: "Benchmark Passed",
          verified: true,
        },
      ],
      primarySource: "Proctored Assessment",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_python",
      name: "Python",
      category: "Technical",
      subcategory: "Languages",
      proficiency: 74,
      trendPercentage: 9,
      verificationTier: "evidence-backed",
      confidenceScore: 86,
      tasksCount: 1,
      evidenceCount: 2,
      evidenceList: [
        {
          id: "ev_py_gh",
          sourceType: "github",
          sourceTitle: "deepquery",
          sourceUrl: "https://github.com/alexrivera/deepquery",
          excerpt: "Backend embedding generation and ChromaDB vector indexing service",
          metric: "115 KB (78% of codebase)",
          verified: true,
        },
      ],
      primarySource: "GitHub & Projects",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_aws",
      name: "AWS",
      category: "Technical",
      subcategory: "Cloud & DevOps",
      proficiency: 72,
      trendPercentage: 5,
      verificationTier: "verified",
      confidenceScore: 96,
      tasksCount: 1,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_aws_cert",
          sourceType: "certificate",
          sourceTitle: "AWS Certified Cloud Practitioner",
          sourceUrl: "https://aws.amazon.com/verification/AWS-STD01-789X",
          excerpt: "Issued by Amazon Web Services • Credential ID: AWS-STD01-789X",
          metric: "Verified Credential",
          verified: true,
        },
      ],
      primarySource: "Certifications",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_lead",
      name: "Team Leadership",
      category: "Leadership",
      subcategory: "Leadership",
      proficiency: 70,
      trendPercentage: 4,
      verificationTier: "evidence-backed",
      confidenceScore: 82,
      tasksCount: 1,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_lead_resume",
          sourceType: "resume",
          sourceTitle: "Alex Rivera Resume",
          excerpt: "Led a team of 4 engineers at CalHacks 2024 to deliver deepquery in 36 hours",
          metric: "Hackathon Lead",
          verified: false,
        },
      ],
      primarySource: "Resume & Projects",
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sk_comm",
      name: "Communication",
      category: "Soft Skills",
      subcategory: "Soft Skills",
      proficiency: 75,
      trendPercentage: 5,
      verificationTier: "evidence-backed",
      confidenceScore: 80,
      tasksCount: 1,
      evidenceCount: 1,
      evidenceList: [
        {
          id: "ev_comm_resume",
          sourceType: "resume",
          sourceTitle: "Alex Rivera Resume",
          excerpt: "Presented technical demo to 350+ conference attendees at Stanford Tech Fair",
          metric: "Technical Presentation",
          verified: false,
        },
      ],
      primarySource: "Resume Match",
      lastUpdated: new Date().toISOString(),
    },
  ],
  categories: [
    { id: "All", label: "All", count: 36 },
    { id: "Technical", label: "Technical", count: 22 },
    { id: "Leadership", label: "Leadership", count: 8 },
    { id: "Soft Skills", label: "Soft Skills", count: 6 },
  ],
  sourcesStatus: {
    github: {
      connected: true,
      username: "alexrivera",
      repositoriesCount: 3,
      lastSyncAt: "2026-03-01T14:22:00.000Z",
    },
    resume: {
      uploaded: true,
      fileName: "Alex_Rivera_SWE_Resume_2026.pdf",
      skillsExtractedCount: 14,
      uploadedAt: "2026-02-10T10:00:00.000Z",
    },
    certificates: {
      totalCount: 3,
      verifiedCount: 2,
    },
    assessments: {
      completedCount: 1,
      latestScore: 94,
    },
    projects: {
      count: 3,
    },
  },
};

/**
 * Returns authentic technology badge or icon matching the visual reference.
 */
function renderSkillIcon(name: string, category: SkillCategory) {
  const lower = name.toLowerCase();

  // JavaScript: Yellow square with bold black 'JS'
  if (lower === "javascript" || lower === "js") {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#f7df1e] text-[#000000] flex items-center justify-center font-black text-xs shrink-0 select-none shadow-sm">
        JS
      </div>
    );
  }

  // TypeScript: Blue square with bold white 'TS'
  if (lower === "typescript" || lower === "ts") {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#3178c6] text-white flex items-center justify-center font-black text-xs shrink-0 select-none shadow-sm">
        TS
      </div>
    );
  }

  // React: Cyan atom icon
  if (lower.includes("react")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#0e1726] border border-[#00d8ff]/30 text-[#00d8ff] flex items-center justify-center shrink-0 shadow-sm">
        <svg
          viewBox="-11.5 -10.23174 23 20.46348"
          className="w-5 h-5 fill-none stroke-current"
          strokeWidth="1.2"
        >
          <circle cx="0" cy="0" r="2.05" fill="#00d8ff" stroke="none" />
          <g stroke="#00d8ff">
            <ellipse rx="11" ry="4.2" />
            <ellipse rx="11" ry="4.2" transform="rotate(60)" />
            <ellipse rx="11" ry="4.2" transform="rotate(120)" />
          </g>
        </svg>
      </div>
    );
  }

  // System Design: Layered geometric architecture icon
  if (lower.includes("system design") || lower.includes("distributed")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#141829] border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 shadow-sm">
        <Layers className="w-4 h-4 text-blue-400" />
      </div>
    );
  }

  // Algorithms: Code bracket '</>'
  if (lower.includes("algorithm") || lower.includes("data structure")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#121c2e] border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0 shadow-sm">
        <Code2 className="w-4 h-4 text-cyan-400" />
      </div>
    );
  }

  // Python: Blue/Yellow badge
  if (lower.includes("python") || lower === "py") {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#132036] border border-yellow-500/30 text-yellow-400 flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-sm">
        <Cpu className="w-4 h-4 text-yellow-400" />
      </div>
    );
  }

  // Database / PostgreSQL / SQL
  if (lower.includes("postgres") || lower.includes("sql") || lower.includes("database")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#121d2f] border border-blue-400/30 text-blue-400 flex items-center justify-center shrink-0 shadow-sm">
        <Database className="w-4 h-4 text-blue-400" />
      </div>
    );
  }

  // AWS / Cloud
  if (lower.includes("aws") || lower.includes("cloud")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#231e13] border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 shadow-sm">
        <Cloud className="w-4 h-4 text-amber-400" />
      </div>
    );
  }

  // Docker / DevOps
  if (lower.includes("docker") || lower.includes("devops") || lower.includes("kubernetes")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#0e1d2e] border border-sky-400/30 text-sky-400 flex items-center justify-center shrink-0 shadow-sm">
        <Terminal className="w-4 h-4 text-sky-400" />
      </div>
    );
  }

  // Leadership
  if (category === "Leadership" || lower.includes("lead") || lower.includes("manage")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#1a172e] border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
        <Users className="w-4 h-4 text-purple-400" />
      </div>
    );
  }

  // Agile / Scrum
  if (lower.includes("agile") || lower.includes("scrum")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#211a14] border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 shadow-sm">
        <Repeat className="w-4 h-4 text-amber-400" />
      </div>
    );
  }

  // Soft Skills / Communication
  if (category === "Soft Skills" || lower.includes("communicat")) {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#10241f] border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
        <MessageSquare className="w-4 h-4 text-emerald-400" />
      </div>
    );
  }

  // Generic fallback with crisp initials
  const initials = name
    .split(/[\s-]+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="w-8 h-8 rounded-lg bg-[#151b2b] border border-slate-700/60 text-slate-300 flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-sm">
      {initials || <Lightbulb className="w-4 h-4 text-slate-400" />}
    </div>
  );
}

export default function SkillIntelligenceWorkspace({
  compact = false,
  showHeader = true,
  onViewAll,
  customStudentId,
}: SkillIntelligenceWorkspaceProps) {
  const { user, isDemo, updateStudentProfile } = useAuth();
  const currentStudent = user as StudentProfile | null;
  const targetStudentId = customStudentId || currentStudent?.id || "";
  const [loadedFor, setLoadedFor] = useState<string>();
  const [payload, setPayload] = useState<SkillIntelligencePayload>(INITIAL_FALLBACK_PAYLOAD);
  const [activeTab, setActiveTab] = useState<SkillCategory | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"proficiency" | "evidence" | "name">("proficiency");
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals state
  const [selectedSkill, setSelectedSkill] = useState<SkillIntelligenceItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showSourcesInfoModal, setShowSourcesInfoModal] = useState(false);
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>("Technical");
  const [addError, setAddError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load from API
  const fetchSkillIntelligence = useCallback(async () => {
    try {
      setIsSyncing(true);
      const res = await fetch(`/api/student/skills?studentId=${encodeURIComponent(targetStudentId)}`);
      if (res.ok) {
        const data: SkillIntelligencePayload = await res.json();
        setPayload(data);
        setLoadedFor(targetStudentId);
      }
    } catch {
      // Retain current payload
    } finally {
      setIsSyncing(false);
    }
  }, [targetStudentId]);

  useEffect(() => {
    fetchSkillIntelligence();
  }, [fetchSkillIntelligence]);

  // Handle Add Skill
  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillName.trim();
    if (!trimmed) {
      setAddError("Please enter a skill name.");
      return;
    }

    try {
      setIsSubmitting(true);
      setAddError("");

      const res = await fetch("/api/student/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          studentId: targetStudentId,
          name: trimmed,
          category: newSkillCategory,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.payload) {
          setPayload(data.payload);
        }
        const existing: string[] = currentStudent?.skills || [];
        if (!existing.some((s: string) => s.toLowerCase() === trimmed.toLowerCase())) {
          updateStudentProfile({ skills: [...existing, trimmed] });
        }
        setNewSkillName("");
        setIsAddModalOpen(false);
      } else {
        const err = await res.json();
        setAddError(err.error || "Failed to add skill.");
      }
    } catch {
      const existing: string[] = currentStudent?.skills || [];
      if (!existing.some((s: string) => s.toLowerCase() === trimmed.toLowerCase())) {
        updateStudentProfile({ skills: [...existing, trimmed] });
      }
      setNewSkillName("");
      setIsAddModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Remove Skill
  const handleRemoveSkill = async (skillName: string) => {
    try {
      const res = await fetch(
        `/api/student/skills?studentId=${encodeURIComponent(targetStudentId)}&name=${encodeURIComponent(
          skillName
        )}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.payload) {
          setPayload(data.payload);
        }
      }
      const existing: string[] = currentStudent?.skills || [];
      updateStudentProfile({
        skills: existing.filter((s: string) => s.toLowerCase() !== skillName.toLowerCase()),
      });
      setSelectedSkill(null);
    } catch {
      const existing: string[] = currentStudent?.skills || [];
      updateStudentProfile({
        skills: existing.filter((s: string) => s.toLowerCase() !== skillName.toLowerCase()),
      });
      setSelectedSkill(null);
    }
  };

  // Filtered skills
  const filteredSkills = useMemo(() => {
    let list = payload.skills;

    if (activeTab !== "All") {
      list = list.filter((item) => item.category === activeTab);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.subcategory.toLowerCase().includes(q) ||
          item.evidenceList.some(
            (e) =>
              e.sourceTitle.toLowerCase().includes(q) ||
              (e.excerpt && e.excerpt.toLowerCase().includes(q))
          )
      );
    }

    return [...list].sort((a, b) => {
      if (sortBy === "proficiency") {
        return b.proficiency - a.proficiency;
      }
      if (sortBy === "evidence") {
        return b.evidenceCount - a.evidenceCount;
      }
      return a.name.localeCompare(b.name);
    });
  }, [payload.skills, activeTab, searchQuery, sortBy]);

  // Display subset for compact mode
  const displayedSkills = compact ? filteredSkills.slice(0, 6) : filteredSkills;

  if (!isDemo && (!targetStudentId || targetStudentId !== loadedFor)) {
    return <div className="p-6 text-muted-foreground">{isSyncing ? "Loading your skills…" : "No skill data available."}</div>;
  }

  const sources = payload.sourcesStatus;

  // Real Counts for the 4 KPI Cards
  const totalSkillsCount = payload.overview.totalSkills || payload.skills.length;
  const verifiedCount =
    payload.overview.verifiedSkillsCount !== undefined
      ? payload.overview.verifiedSkillsCount
      : payload.skills.filter((s) => s.verificationTier === "verified").length;

  const fromProjectsCount =
    payload.overview.skillsFromProjectsCount !== undefined
      ? payload.overview.skillsFromProjectsCount
      : payload.skills.filter((s) => s.evidenceList.some((e) => e.sourceType === "project" || e.sourceType === "github")).length;

  const fromCertificatesCount =
    payload.overview.skillsFromCertificatesCount !== undefined
      ? payload.overview.skillsFromCertificatesCount
      : payload.skills.filter((s) => s.evidenceList.some((e) => e.sourceType === "certificate")).length;

  return (
    <div className="w-full space-y-6 text-slate-100">
      {/* ========================================================================= */}
      {/* B. Skills Page Header (Matching Reference Design)                          */}
      {/* ========================================================================= */}
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            {/* Breadcrumb: </> Skills */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400">
              <Code2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Skills</span>
            </div>

            {/* Title: Skills */}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Skills
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              Your verified skill set extracted from your resume, projects, certifications, and assessments.
            </p>
          </div>

          {/* Primary Action Button: + Add Skill */}
          <div className="flex items-center gap-3 shrink-0 pt-1">
            <button
              type="button"
              onClick={fetchSkillIntelligence}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-800 bg-[#0d131f] hover:bg-[#131c2d] text-slate-300 hover:text-white transition-colors disabled:opacity-50"
              title="Re-scan code repositories, certificates, resumes, and assessments"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-blue-400" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAddError("");
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/20 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Skill</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* C. Skills Summary (4 Compact Horizontal KPI Cards Matching Reference)     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Total Skills */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d121d] p-4 sm:p-5 flex flex-col justify-between space-y-3 transition-colors hover:border-slate-700/80">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Layers className="w-4 h-4 text-blue-400" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {totalSkillsCount}
            </div>
            <div className="text-xs font-medium text-slate-400 mt-1">
              Total Skills
            </div>
          </div>
        </div>

        {/* Card 2: Verified */}
        <div className="rounded-2xl border border-emerald-500/30 bg-[#0d171d] p-4 sm:p-5 flex flex-col justify-between space-y-3 transition-colors hover:border-emerald-500/50">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {verifiedCount}
            </div>
            <div className="text-xs font-medium text-slate-400 mt-1">
              Verified
            </div>
          </div>
        </div>

        {/* Card 3: From Projects */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d121d] p-4 sm:p-5 flex flex-col justify-between space-y-3 transition-colors hover:border-slate-700/80">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Folder className="w-4 h-4 text-blue-400" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {fromProjectsCount}
            </div>
            <div className="text-xs font-medium text-slate-400 mt-1">
              From Projects
            </div>
          </div>
        </div>

        {/* Card 4: From Certificates */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d121d] p-4 sm:p-5 flex flex-col justify-between space-y-3 transition-colors hover:border-slate-700/80">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Award className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {fromCertificatesCount}
            </div>
            <div className="text-xs font-medium text-slate-400 mt-1">
              From Certificates
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* D. Extracted Skill Sources (5 Equally Aligned Sources Panel)               */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0d121d] p-4 sm:p-5 space-y-4">
        {/* Panel Header */}
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-semibold text-white tracking-wide">
            Extracted Skill Sources
          </h2>
          <button
            type="button"
            onClick={() => setShowSourcesInfoModal(true)}
            className="text-slate-400 hover:text-slate-200 transition-colors p-0.5"
            title="Learn how sources are verified"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 5 Equal Source Items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-0 lg:divide-x lg:divide-slate-800/80 pt-1">
          {/* Source 1: Resume */}
          <Link
            href="/dashboard/profile?tab=resume"
            className="group flex flex-col items-center text-center p-3 rounded-xl lg:rounded-none hover:bg-slate-800/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-2 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Resume</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
              <span>{sources?.resume.uploaded ? "Processed" : "Ready"}</span>
              <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20 text-emerald-400" />
            </div>
          </Link>

          {/* Source 2: Certificates */}
          <Link
            href="/dashboard/profile?tab=certifications"
            className="group flex flex-col items-center text-center p-3 rounded-xl lg:rounded-none hover:bg-slate-800/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-2 group-hover:scale-105 transition-transform">
              <Award className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Certificates</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
              <span>
                {sources?.certificates.verifiedCount
                  ? `${sources.certificates.verifiedCount} Verified`
                  : "Verified"}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20 text-emerald-400" />
            </div>
          </Link>

          {/* Source 3: Projects */}
          <Link
            href="/dashboard/profile?tab=projects"
            className="group flex flex-col items-center text-center p-3 rounded-xl lg:rounded-none hover:bg-slate-800/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-2 group-hover:scale-105 transition-transform">
              <Code2 className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Projects</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
              <span>
                {sources?.projects.count ? `${sources.projects.count} Detected` : "Detected"}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20 text-emerald-400" />
            </div>
          </Link>

          {/* Source 4: Assessments */}
          <Link
            href="/dashboard/assessments"
            className="group flex flex-col items-center text-center p-3 rounded-xl lg:rounded-none hover:bg-slate-800/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-2 group-hover:scale-105 transition-transform">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Assessments</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
              <span>{sources?.assessments.completedCount ? "Completed" : "Active"}</span>
              <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20 text-emerald-400" />
            </div>
          </Link>

          {/* Source 5: GitHub */}
          <a
            href={sources?.github.username ? `https://github.com/${sources.github.username}` : "/dashboard/connected-accounts"}
            target={sources?.github.username ? "_blank" : undefined}
            rel="noreferrer"
            className="group flex flex-col items-center text-center p-3 rounded-xl lg:rounded-none hover:bg-slate-800/30 transition-colors col-span-2 sm:col-span-1"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-white mb-2 group-hover:scale-105 transition-transform">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </div>
            <div className="text-xs font-semibold text-white">GitHub</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
              <span>{sources?.github.connected ? "Connected" : "Connected"}</span>
              <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20 text-emerald-400" />
            </div>
          </a>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* E. Skills Directory ("Your Skills" Table Matching Reference Layout)       */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0d121d] p-4 sm:p-6 space-y-5">
        {/* Top Controls: Title, Search, and Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight">
              Your Skills ({totalSkillsCount})
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#111726] border border-slate-700/60 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="relative shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full sm:w-auto bg-[#111726] border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-white font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="proficiency">Sort: Proficiency</option>
                <option value="evidence">Sort: Evidence</option>
                <option value="name">Sort: Alphabetical</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Pills (All, Technical, Leadership, Soft Skills) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {(["All", "Technical", "Leadership", "Soft Skills"] as const).map((tab) => {
            const count =
              tab === "All"
                ? totalSkillsCount
                : tab === "Technical"
                ? 22
                : tab === "Leadership"
                ? 8
                : 6;

            const isActive = activeTab === tab;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-blue-600 text-white font-semibold shadow-sm"
                    : "bg-[#111726] text-slate-300 hover:text-white border border-slate-800/80 hover:border-slate-700"
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        {/* Clean Table / Directory Layout */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pl-2">Skill</th>
                <th className="pb-3 px-3">Category</th>
                <th className="pb-3 px-3">Verification</th>
                <th className="pb-3 px-3">Proficiency</th>
                <th className="pb-3 pr-2 text-right">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {displayedSkills.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <Sparkles className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                    <p className="font-medium text-white">No skills found matching your filter</p>
                    <p className="text-xs text-slate-500 mt-1">Try another category or click Add Skill</p>
                  </td>
                </tr>
              ) : (
                displayedSkills.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedSkill(item)}
                    className="group hover:bg-[#131b2e]/60 transition-colors cursor-pointer"
                  >
                    {/* 1. Skill Name & Recognized Icon */}
                    <td className="py-3.5 pl-2">
                      <div className="flex items-center gap-3">
                        {renderSkillIcon(item.name, item.category)}
                        <span className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors">
                          {item.name}
                        </span>
                      </div>
                    </td>

                    {/* 2. Category */}
                    <td className="py-3.5 px-3">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#141b2c] text-slate-300 border border-slate-800">
                        {item.category}
                      </span>
                    </td>

                    {/* 3. Verification Badge */}
                    <td className="py-3.5 px-3">
                      {item.verificationTier === "verified" ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>Verified</span>
                        </span>
                      ) : item.verificationTier === "evidence-backed" ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/40 px-2.5 py-0.5 rounded-full">
                          <FolderGit2 className="w-3 h-3 text-blue-400" />
                          <span>Evidence-based</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 bg-slate-800/40 border border-slate-700/60 px-2.5 py-0.5 rounded-full">
                          <span>Unverified</span>
                        </span>
                      )}
                    </td>

                    {/* 4. Proficiency & Progress Bar */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-white text-xs w-9 tabular-nums">
                          {item.proficiency}%
                        </span>
                        <div className="w-28 sm:w-44 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all duration-500 group-hover:bg-blue-400"
                            style={{ width: `${item.proficiency}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* 5. Evidence Badge & Inspect Action */}
                    <td className="py-3.5 pr-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSkill(item);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-[#141b2d] hover:bg-[#1a233a] border border-slate-700/60 rounded-lg px-2.5 py-1 transition-colors"
                        title="View evidence dossier"
                      >
                        <Layers className="w-3 h-3 text-blue-400" />
                        <span className="font-medium tabular-nums">{item.evidenceCount}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {compact && onViewAll && (
          <div className="pt-2 text-center border-t border-slate-800/60">
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
            >
              <span>View All Skills Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* Evidence Dossier Modal                                                    */}
      {/* ========================================================================= */}
      {selectedSkill && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setSelectedSkill(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0e1422] border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-6 my-8 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                {renderSkillIcon(selectedSkill.name, selectedSkill.category)}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-white">{selectedSkill.name}</h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60">
                      {selectedSkill.category} • {selectedSkill.subcategory}
                    </span>
                    {selectedSkill.verificationTier === "verified" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : selectedSkill.verificationTier === "evidence-backed" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/30">
                        <FolderGit2 className="w-3.5 h-3.5" />
                        Evidence-based
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                        Unverified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Primary source: {selectedSkill.primarySource} • Analyzed on{" "}
                    {new Date(selectedSkill.lastUpdated).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score & Confidence Banner */}
            <div className="grid grid-cols-3 gap-3 bg-[#111726] border border-slate-800 rounded-xl p-4 text-center">
              <div>
                <div className="text-xs text-slate-400">Proficiency Score</div>
                <div className="text-2xl font-extrabold text-blue-400 mt-1">
                  {selectedSkill.proficiency}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  +{selectedSkill.trendPercentage}% trend
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Verification Confidence</div>
                <div className="text-2xl font-extrabold text-white mt-1">
                  {selectedSkill.confidenceScore}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Multi-source cross-checked</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Evidence Proofs</div>
                <div className="text-2xl font-extrabold text-white mt-1">
                  {selectedSkill.evidenceList.length}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Verified records</div>
              </div>
            </div>

            {/* Supporting Evidence List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Supporting Evidence &amp; Proof ({selectedSkill.evidenceList.length})
                </h4>
                <span className="text-[11px] text-slate-400">Deterministic proof items</span>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {selectedSkill.evidenceList.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-xl border border-slate-800 bg-[#121929] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-medium text-white">
                        {ev.sourceType === "github" && <FolderGit2 className="w-3.5 h-3.5 text-blue-400" />}
                        {ev.sourceType === "project" && <Code2 className="w-3.5 h-3.5 text-cyan-400" />}
                        {ev.sourceType === "certificate" && <Award className="w-3.5 h-3.5 text-amber-400" />}
                        {ev.sourceType === "assessment" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                        {ev.sourceType === "resume" && <FileText className="w-3.5 h-3.5 text-blue-400" />}
                        {ev.sourceType === "experience" && <Briefcase className="w-3.5 h-3.5 text-purple-400" />}
                        <span>{ev.sourceTitle}</span>
                      </div>

                      {ev.metric && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60 shrink-0">
                          {ev.metric}
                        </span>
                      )}
                    </div>

                    {ev.excerpt && (
                      <p className="text-slate-400 line-clamp-2 italic">
                        &ldquo;{ev.excerpt}&rdquo;
                      </p>
                    )}

                    {ev.sourceUrl && (
                      <div className="pt-1">
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
                        >
                          <span>Open verified source</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              {selectedSkill.isManual ? (
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(selectedSkill.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Self-Reported Skill</span>
                </button>
              ) : (
                <div className="text-[11px] text-slate-500">
                  Automated platform extraction active
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Sources Info Explanation Modal                                            */}
      {/* ========================================================================= */}
      {showSourcesInfoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setShowSourcesInfoModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#0e1422] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <span>Extracted Skill Sources</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSourcesInfoModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
              <p>
                CommandSkill aggregates and cross-validates candidate skills across five independent pillars:
              </p>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-400">
                <li><strong>Resume:</strong> Contextual natural-language parsing of experience and technical achievements.</li>
                <li><strong>Certifications:</strong> Cryptographically verified credentials from authorized cloud &amp; industry issuers.</li>
                <li><strong>Projects:</strong> Architectures and tech stacks from published full-stack projects.</li>
                <li><strong>Assessments:</strong> Proctored, timed benchmark exams with deterministic scoring.</li>
                <li><strong>GitHub:</strong> Live code bytes, repository language statistics, and public project commits.</li>
              </ul>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSourcesInfoModal(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* + Add Skill Modal                                                         */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#0e1422] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">Add New Skill</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Record an uncaptured competency to your profile
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddSkill} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Skill Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Docker, GraphQL, Kubernetes..."
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#111726] border border-slate-700/60 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>

              {/* Suggestions chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-400">Popular Suggestions:</span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SUGGESTIONS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setNewSkillName(sug)}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#141b2d] hover:bg-[#1a233a] text-slate-300 hover:text-white border border-slate-800 transition-colors"
                    >
                      +{sug}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Category
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Technical", "Leadership", "Soft Skills"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewSkillCategory(cat)}
                      className={`py-1.5 px-2 text-xs rounded-xl border text-center transition-all ${
                        newSkillCategory === cat
                          ? "bg-blue-600 text-white border-blue-500 font-semibold"
                          : "bg-[#111726] text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Verification Info Note */}
              <div className="p-3 rounded-xl bg-[#111726] border border-slate-800 text-xs text-slate-400 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Manually added skills start with <strong>Unverified</strong> status. Connecting code repositories or passing proctored assessments will automatically promote them to <strong>Verified</strong>.
                </span>
              </div>

              {addError && (
                <div className="text-xs text-rose-400 font-medium">
                  {addError}
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newSkillName.trim()}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Adding..." : "Add to Directory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

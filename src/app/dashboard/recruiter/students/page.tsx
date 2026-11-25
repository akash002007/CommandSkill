"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  UserCheck,
  Send,
  Bookmark,
  Code2,
  X,
  Calendar,
  Compass,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Avatar } from "@/components/ui/Avatar";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import {
  CandidateProfileModal,
  CandidateModalData,
} from "@/components/dashboard/CandidateProfileModal";
import { RecruiterCareerDNAModal } from "@/components/recruiter/RecruiterCareerDNAModal";
import { RecruiterCareerDNASection } from "@/components/recruiter/RecruiterCareerDNASection";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { getClientAuthHeaders } from "@/lib/auth-client";
import { RecruiterStudentCandidate } from "@/types";
import { cn } from "@/lib/utils";

type TalentTab = "discovery" | "shortlisted";

interface ApiErrorState {
  status: number;
  message: string;
}

const PAGE_SIZE = 18;

function RecruiterTalentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success, error: toastError } = useToast();
  const { startRecruiterConversation, scheduleInterview } = useData();

  const tabParam = searchParams.get("tab");
  const initialTab: TalentTab =
    tabParam === "shortlisted" ? "shortlisted" : "discovery";
  const [activeTab, setActiveTab] = useState<TalentTab>(initialTab);

  useEffect(() => {
    if (tabParam === "shortlisted") {
      setActiveTab("shortlisted");
    } else if (tabParam === "discovery") {
      setActiveTab("discovery");
    }
  }, [tabParam]);

  const [students, setStudents] = useState<RecruiterStudentCandidate[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalDiscoveryCount, setTotalDiscoveryCount] = useState(0);
  const [shortlistedCount, setShortlistedCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [facetSkills, setFacetSkills] = useState<string[]>([]);
  const [facetUniversities, setFacetUniversities] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState<ApiErrorState | null>(null);
  const [shortlistingId, setShortlistingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStream, setSelectedStream] = useState<string>("all");
  const [selectedUniversity, setSelectedUniversity] = useState<string>("all");
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [selectedGradYear, setSelectedGradYear] = useState<string>("all");
  const [minCgpaFilter, setMinCgpaFilter] = useState<string>("all");
  const [careerDnaFilter, setCareerDnaFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("recommended");

  // Profile Modal State
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateModalData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Career DNA Modal State
  const [selectedDnaCandidate, setSelectedDnaCandidate] = useState<any | null>(
    null
  );
  const [isDnaModalOpen, setIsDnaModalOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchStudents = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorState(null);

    try {
      const params = new URLSearchParams();
      params.set("tab", activeTab);
      if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
      if (selectedStream !== "all") params.set("stream", selectedStream);
      if (selectedUniversity !== "all")
        params.set("university", selectedUniversity);
      if (selectedSkill !== "all") params.set("skill", selectedSkill);
      if (selectedGradYear !== "all") params.set("gradYear", selectedGradYear);
      if (minCgpaFilter !== "all") params.set("minCgpa", minCgpaFilter);
      if (careerDnaFilter !== "all") params.set("careerDna", careerDnaFilter);
      params.set("sortBy", sortBy);
      params.set("page", String(page));
      params.set("pageSize", String(PAGE_SIZE));

      const res = await fetch(`/api/recruiter/students?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: getClientAuthHeaders(),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorState({
          status: res.status,
          message:
            data?.error ||
            `Failed to load student directory (HTTP ${res.status}).`,
        });
        setStudents([]);
        return;
      }

      setStudents(Array.isArray(data?.students) ? data.students : []);
      setTotalCount(typeof data?.totalCount === "number" ? data.totalCount : 0);
      setTotalDiscoveryCount(
        typeof data?.totalDiscoveryCount === "number"
          ? data.totalDiscoveryCount
          : 0
      );
      setShortlistedCount(
        typeof data?.shortlistedCount === "number" ? data.shortlistedCount : 0
      );
      setTotalPages(typeof data?.totalPages === "number" ? data.totalPages : 1);
      if (Array.isArray(data?.facets?.skills)) {
        setFacetSkills(data.facets.skills);
      }
      if (Array.isArray(data?.facets?.universities)) {
        setFacetUniversities(data.facets.universities);
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setErrorState({
        status: 500,
        message:
          err?.message ||
          "Network error while loading student profiles. Please retry.",
      });
      setStudents([]);
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [
    activeTab,
    debouncedSearch,
    selectedStream,
    selectedUniversity,
    selectedSkill,
    selectedGradYear,
    minCgpaFilter,
    careerDnaFilter,
    sortBy,
    page,
  ]);

  useEffect(() => {
    fetchStudents();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [fetchStudents]);

  const handleTabChange = (tab: TalentTab) => {
    setActiveTab(tab);
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "discovery") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const qs = params.toString();
    router.replace(
      qs ? `/dashboard/recruiter/students?${qs}` : "/dashboard/recruiter/students",
      { scroll: false }
    );
  };

  const handleToggleShortlist = async (studentId: string) => {
    if (shortlistingId === studentId) return;
    setShortlistingId(studentId);

    try {
      const res = await fetch("/api/recruiter/students", {
        method: "PATCH",
        headers: getClientAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ studentId }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toastError(
          data?.error || `Failed to update shortlist (HTTP ${res.status}).`
        );
        return;
      }

      const nextIsShortlisted = Boolean(data?.isShortlisted);
      if (typeof data?.shortlistedCount === "number") {
        setShortlistedCount(data.shortlistedCount);
      }

      setStudents((prev) => {
        if (activeTab === "shortlisted" && !nextIsShortlisted) {
          return prev.filter((s) => s.id !== studentId);
        }
        return prev.map((s) =>
          s.id === studentId ? { ...s, isShortlisted: nextIsShortlisted } : s
        );
      });

      if (activeTab === "shortlisted" && !nextIsShortlisted) {
        setTotalCount((c) => Math.max(0, c - 1));
      }

      success(
        nextIsShortlisted
          ? "Candidate added to shortlist."
          : "Candidate removed from shortlist."
      );
    } catch (err: any) {
      toastError(err?.message || "Network error while updating shortlist.");
    } finally {
      setShortlistingId(null);
    }
  };

  const handleOpenCandidate = (student: RecruiterStudentCandidate) => {
    setSelectedCandidate({
      id: student.id,
      name: student.name,
      avatar: student.avatar,
      university: student.university,
      degree: student.degree,
      branch: student.branch,
      academicStream: student.academicStream,
      specialization: student.specialization,
      graduationYear: student.graduationYear,
      cgpa: student.cgpa,
      location: student.location,
      skills: Array.isArray(student.skills) ? student.skills : [],
      bio: student.bio || "",
      resumeUrl: student.resumeUrl,
      portfolioUrl: student.portfolioUrl,
      githubUrl: student.githubUrl,
      linkedinUrl: student.linkedinUrl,
      behanceUrl: student.behanceUrl,
      researchGateUrl: student.researchGateUrl,
      ssrnUrl: student.ssrnUrl,
      projects: Array.isArray(student.projects) ? student.projects : [],
      certifications: Array.isArray(student.certifications)
        ? student.certifications
        : [],
      careerDNA: (student as any).careerDNA,
    });
    setIsModalOpen(true);
  };

  const handleMessageCandidate = (student: RecruiterStudentCandidate) => {
    startRecruiterConversation({
      id: student.id,
      name: student.name,
      avatar: student.avatar || "",
      role: student.degree || "Student",
      college: student.university || "University",
    });
    router.push("/dashboard/recruiter/messages");
  };

  const handleFastTrackInterview = (student: RecruiterStudentCandidate) => {
    scheduleInterview({
      candidateId: student.id,
      candidateName: student.name,
      candidateAvatar: student.avatar || "",
      candidateUniversity: student.university || "University",
      candidateRole: student.degree || "Student",
      internshipTitle: `${student.specialization || student.degree || "Engineering"} Screening Round`,
      date: "Oct 26, 2026",
      time: "03:00 PM",
      duration: "45 mins",
      type: "Video",
      interviewerName: "Recruiting Panel",
      meetingLink: "https://meet.google.com/commandskill-screening",
    });
    success(`Scheduled interview invite with ${student.name}`);
  };

  const handleOpenDnaModal = (student: RecruiterStudentCandidate) => {
    setSelectedDnaCandidate({
      name: student.name,
      careerDNA: (student as any).careerDNA,
    });
    setIsDnaModalOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedStream("all");
    setSelectedUniversity("all");
    setSelectedSkill("all");
    setSelectedGradYear("all");
    setMinCgpaFilter("all");
    setCareerDnaFilter("all");
    setSortBy("recommended");
    setPage(1);
  };

  const hasActiveFilters =
    selectedStream !== "all" ||
    selectedUniversity !== "all" ||
    selectedSkill !== "all" ||
    selectedGradYear !== "all" ||
    minCgpaFilter !== "all" ||
    careerDnaFilter !== "all" ||
    Boolean(searchQuery);

  return (
    <RoleGuard allowedRole="recruiter">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Talent Discovery &amp; Shortlist Bench</span>
            </div>
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
              Talent
            </h1>
            <p className="text-xs text-muted-foreground">
              {activeTab === "shortlisted"
                ? "Curated bench of high-priority student talent ready for outreach and interviews."
                : "Search verified student engineers using GitHub-powered Career DNA scores and verified code evidence."}
            </p>
          </div>
        </div>

        {/* Top-level Consolidation Tabs: Discovery + Shortlisted */}
        <div
          role="tablist"
          aria-label="Talent views"
          className="inline-flex flex-wrap max-w-full items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "discovery"}
            onClick={() => handleTabChange("discovery")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
              activeTab === "discovery"
                ? "bg-card text-foreground shadow-xs border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Compass className="w-3.5 h-3.5 text-blue-500" />
            <span>Discovery</span>
            <Badge
              variant="outline"
              size="sm"
              className="text-[10px] px-1.5 py-0 h-4 font-semibold"
            >
              {totalDiscoveryCount}
            </Badge>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "shortlisted"}
            onClick={() => handleTabChange("shortlisted")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
              activeTab === "shortlisted"
                ? "bg-card text-foreground shadow-xs border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            <span>Shortlisted</span>
            {shortlistedCount > 0 && (
              <Badge
                variant="emerald"
                size="sm"
                className="text-[10px] px-1.5 py-0 h-4 font-bold"
              >
                {shortlistedCount}
              </Badge>
            )}
          </button>
        </div>

        {/* Filter Panel */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <Input
                placeholder="Search by name or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>

            <div>
              <Select
                value={selectedSkill}
                onChange={(e) => {
                  setSelectedSkill(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Skills &amp; Stacks</option>
                {facetSkills.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>

            {/* Career DNA Tier Filter */}
            <div>
              <Select
                value={careerDnaFilter}
                onChange={(e) => {
                  setCareerDnaFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Career DNA: Any</option>
                <option value="90">90+ Exceptional</option>
                <option value="80">80+ Strong</option>
                <option value="70">70+ Good</option>
                <option value="60">60+ Developing</option>
                <option value="below60">Below 60</option>
              </Select>
            </div>

            {/* Sorting Dropdown */}
            <div>
              <Select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="dna_high">Career DNA: High → Low</option>
                <option value="dna_low">Career DNA: Low → High</option>
                <option value="profile_strength">Profile Strength</option>
              </Select>
            </div>

            <div>
              <Select
                value={selectedUniversity}
                onChange={(e) => {
                  setSelectedUniversity(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Universities</option>
                {facetUniversities.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Select
                value={minCgpaFilter}
                onChange={(e) => {
                  setMinCgpaFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Any GPA / Score</option>
                <option value="3.5">GPA 3.5+</option>
                <option value="3.8">GPA 3.8+ (High Honors)</option>
                <option value="3.9">GPA 3.9+ (Top 5%)</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>
                Showing {students.length} of {totalCount}{" "}
                {activeTab === "shortlisted" ? "shortlisted" : "candidate"} profile
                {totalCount === 1 ? "" : "s"}
              </span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
              >
                <X className="w-3.5 h-3.5" />
                Reset all filters
              </button>
            )}
          </div>
        </div>

        {/* Error State */}
        {errorState && (
          <Card className="p-6 border-rose-500/40 bg-rose-500/5 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="text-sm font-bold text-foreground">
                  Unable to load student candidates (HTTP {errorState.status})
                </h3>
                <p className="text-xs text-muted-foreground break-words">
                  {errorState.message}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fetchStudents}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Retry
              </Button>
            </div>
          </Card>
        )}

        {/* Loading Skeleton */}
        {isLoading && students.length === 0 && !errorState && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card
                key={i}
                className="p-5 sm:p-6 border-border/80 bg-card space-y-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-muted shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-2/3 rounded bg-muted" />
                    <div className="h-3 w-1/2 rounded bg-muted" />
                  </div>
                </div>
                <div className="h-8 rounded-xl bg-muted/60" />
                <div className="h-20 rounded-2xl bg-muted/50" />
                <div className="h-9 rounded-lg bg-muted/40" />
              </Card>
            ))}
          </div>
        )}

        {/* Empty state for Shortlisted or filtered results */}
        {!isLoading && !errorState && students.length === 0 && (
          <Card className="p-12 text-center border-border bg-card space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <Bookmark className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">
              {activeTab === "shortlisted"
                ? "Your talent shortlist is currently empty"
                : "No student profiles matched these filters"}
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {activeTab === "shortlisted"
                ? "Bookmark promising candidates from Talent Discovery to curate your shortlist bench here."
                : "Try broadening your skill, university, or Career DNA filter criteria."}
            </p>
            <div className="pt-2">
              {activeTab === "shortlisted" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleTabChange("discovery")}
                >
                  Browse Talent Discovery
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                >
                  Reset Filters
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* Candidate Grid */}
        {!errorState && students.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
            {students.map((student) => {
              const skills = Array.isArray(student.skills)
                ? student.skills
                : [];
              const projects = Array.isArray(student.projects)
                ? student.projects
                : [];

              return (
                <Card
                  key={student.id}
                  hoverEffect
                  className="p-5 sm:p-6 border-border/80 bg-card space-y-4 flex flex-col justify-between min-w-0"
                >
                  <div className="space-y-3.5 min-w-0">
                    {/* Avatar & Header */}
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Avatar
                          src={student.avatar}
                          name={student.name}
                          size="lg"
                          isOnline={true}
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-base text-foreground leading-snug break-words">
                            {student.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {student.university || "University"}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {student.degree || "Undergraduate"}{" "}
                            {student.graduationYear
                              ? `(${student.graduationYear})`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={shortlistingId === student.id}
                        onClick={() => handleToggleShortlist(student.id)}
                        className={`p-2 rounded-xl transition-all shrink-0 disabled:opacity-50 ${
                          student.isShortlisted
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                        }`}
                        aria-label={
                          student.isShortlisted
                            ? "Remove from shortlist"
                            : "Add to shortlist"
                        }
                        title={
                          student.isShortlisted
                            ? "Remove from shortlist"
                            : "Add to shortlist"
                        }
                      >
                        {activeTab === "shortlisted" ? (
                          <Bookmark className="w-4 h-4 fill-current" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Stream & GPA pill */}
                    <div className="flex items-center justify-between text-xs p-2 rounded-xl bg-muted/40 border border-border/50 gap-2">
                      <span className="font-semibold text-blue-600 dark:text-blue-400 text-[11px] truncate">
                        {student.academicStream ||
                          student.status ||
                          "Open to Opportunities"}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        CGPA {student.cgpa || "N/A"}
                      </span>
                    </div>

                    {/* Specialization / Major */}
                    {(student.specialization || student.branch) && (
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <span className="font-medium text-foreground">
                          Major:
                        </span>
                        <span className="truncate">
                          {student.specialization || student.branch}
                        </span>
                      </div>
                    )}

                    {/* Bio */}
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {student.bio || "Verified CommandSkill student profile."}
                    </p>

                    {/* Skills */}
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                        Top Skills:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {skills.length > 0 ? (
                          <>
                            {skills.slice(0, 4).map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded bg-muted text-[10px] font-medium text-foreground/80"
                              >
                                {s}
                              </span>
                            ))}
                            {skills.length > 4 && (
                              <span className="px-2 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                                +{skills.length - 4}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">
                            No skills listed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Compact Career DNA Section */}
                    <RecruiterCareerDNASection
                      studentId={student.id}
                      candidateName={student.name}
                      careerDNA={(student as any).careerDNA}
                      compact={true}
                      onOpenFullModal={() => handleOpenDnaModal(student)}
                    />

                    {/* Projects snippet */}
                    {projects.length > 0 && (
                      <div className="pt-2 border-t border-border/40 text-[11px] text-muted-foreground flex items-center justify-between">
                        <span className="flex items-center gap-1 truncate mr-2">
                          <Code2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <strong className="text-foreground truncate">
                            {projects[0]?.title || "Featured Project"}
                          </strong>
                        </span>
                        <span className="shrink-0 text-[10px]">
                          {projects.length}{" "}
                          {projects.length === 1 ? "project" : "projects"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="pt-3 border-t border-border/50 flex items-center justify-between gap-2 text-xs">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs flex-1"
                      onClick={() => handleOpenCandidate(student)}
                    >
                      View Profile
                    </Button>
                    {activeTab === "shortlisted" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-xs px-2.5"
                        title="Fast-track interview"
                        onClick={() => handleFastTrackInterview(student)}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="gradient"
                      size="sm"
                      className="text-xs flex-1"
                      onClick={() => handleMessageCandidate(student)}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" />
                      Message
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!errorState && totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages} ({totalCount} profiles)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Candidate Profile Review Modal */}
        <CandidateProfileModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          candidate={selectedCandidate}
          onMessage={() => {
            if (selectedCandidate) {
              const student = students.find(
                (s) => s.id === selectedCandidate.id
              );
              if (student) handleMessageCandidate(student);
            }
          }}
          onShortlistToggle={() => {
            if (selectedCandidate) {
              handleToggleShortlist(selectedCandidate.id);
            }
          }}
          isShortlisted={
            selectedCandidate
              ? students.find((s) => s.id === selectedCandidate.id)
                  ?.isShortlisted
              : false
          }
        />

        {/* Recruiter Career DNA Evidence Detail Modal */}
        <RecruiterCareerDNAModal
          isOpen={isDnaModalOpen}
          onClose={() => setIsDnaModalOpen(false)}
          candidateName={selectedDnaCandidate?.name || "Candidate"}
          careerDNA={selectedDnaCandidate?.careerDNA}
        />
      </div>
    </RoleGuard>
  );
}

export default function RecruiterFindStudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-muted-foreground">
          Loading talent directory...
        </div>
      }
    >
      <RecruiterTalentContent />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GraduationCap,
  MapPin,
  Edit3,
  Plus,
  Trash2,
  ExternalLink,
  Github,
  Linkedin,
  Globe,
  FileText,
  UploadCloud,
  CheckCircle2,
  Award,
  Download,
  Sparkles,
  Code2,
  Layers,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { Certification, ProjectType, StudentProfile } from "@/types";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { useProfileStrength } from "@/lib/use-profile-strength";
import {
  ACADEMIC_HIERARCHY,
  getProgramsForStream,
  getSpecializationsForProgram,
  isValidAcademicCombination,
} from "@/data/academic-hierarchy";

const VALID_PROFILE_TABS = new Set(["overview", "projects", "resume", "certifications"]);

function ProfileTabQuerySync({ onSyncTab }: { onSyncTab: (tab: string) => void }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  useEffect(() => {
    if (tabParam && VALID_PROFILE_TABS.has(tabParam)) {
      onSyncTab(tabParam);
    } else {
      onSyncTab("overview");
    }
  }, [tabParam, onSyncTab]);

  return null;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateStudentProfile } = useAuth();
  const { projects, addProject, removeProject } = useData();
  const { success, info, error } = useToast();
  const {
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
    isComplete: isProfileComplete,
    breakdown: strengthBreakdown,
  } = useProfileStrength();

  const student = user as StudentProfile | null;
  const resumeInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState("overview");

  const handleTabChange = useCallback(
    (nextTab: string) => {
      if (!VALID_PROFILE_TABS.has(nextTab)) return;
      setActiveTab(nextTab);
      router.replace(`/dashboard/profile?tab=${encodeURIComponent(nextTab)}`, { scroll: false });
    },
    [router]
  );

  // Profile Edit Modal State
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editName, setEditName] = useState(student?.name || "");
  const [editHeadline, setEditHeadline] = useState(student?.headline || "");
  const [editBio, setEditBio] = useState(student?.bio || "");
  const [editLocation, setEditLocation] = useState(student?.location || "");
  const [editUniversity, setEditUniversity] = useState(student?.university || "");
  const [editAcademicStream, setEditAcademicStream] = useState<string>(
    student?.academicStream || "Engineering & Technology"
  );
  const [editDegree, setEditDegree] = useState<string>(student?.degree || "");
  const [editSpecialization, setEditSpecialization] = useState<string>(
    student?.specialization || student?.branch || ""
  );
  const [editGradYear, setEditGradYear] = useState<number>(student?.graduationYear || 2026);
  const [editCgpa, setEditCgpa] = useState<string>(student?.cgpa || "");
  const [editYearOfStudy, setEditYearOfStudy] = useState<string>(student?.yearOfStudy || "");
  const [editGithub, setEditGithub] = useState<string>(student?.socialLinks?.github || "");
  const [editLinkedin, setEditLinkedin] = useState<string>(student?.socialLinks?.linkedin || "");
  const [editPortfolio, setEditPortfolio] = useState<string>(student?.socialLinks?.portfolio || "");
  const [customStream, setCustomStream] = useState("");
  const [customDegree, setCustomDegree] = useState("");
  const [customSpecialization, setCustomSpecialization] = useState("");

  const handleOpenEditModal = () => {
    setEditName(student?.name || "");
    setEditHeadline(student?.headline || "");
    setEditBio(student?.bio || "");
    setEditLocation(student?.location || "");
    setEditUniversity(student?.university || "");
    setEditGradYear(student?.graduationYear || 2026);
    setEditCgpa(student?.cgpa || "");
    setEditYearOfStudy(student?.yearOfStudy || "");
    setEditGithub(student?.socialLinks?.github || "");
    setEditLinkedin(student?.socialLinks?.linkedin || "");
    setEditPortfolio(student?.socialLinks?.portfolio || "");

    // 1. Resolve Academic Stream
    const rawStream = student?.academicStream || "Engineering & Technology";
    const foundStream = ACADEMIC_HIERARCHY.find(
      (s) => s.name.toLowerCase() === rawStream.toLowerCase()
    );

    let streamToSet = "Engineering & Technology";
    let customStreamVal = "";

    if (foundStream) {
      streamToSet = foundStream.name;
    } else if (rawStream) {
      streamToSet = "Other";
      customStreamVal = rawStream;
    }

    setEditAcademicStream(streamToSet);
    setCustomStream(customStreamVal);

    // 2. Resolve Degree / Program within Stream
    const availablePrograms = getProgramsForStream(streamToSet);
    const rawDegree = student?.degree || "";
    const foundProgram = availablePrograms.find(
      (p) => p.name.toLowerCase() === rawDegree.toLowerCase()
    );

    let degreeToSet = availablePrograms[0]?.name || "Other";
    let customDegreeVal = "";

    if (foundProgram) {
      degreeToSet = foundProgram.name;
    } else if (rawDegree) {
      degreeToSet = "Other";
      customDegreeVal = rawDegree;
    }

    setEditDegree(degreeToSet);
    setCustomDegree(customDegreeVal);

    // 3. Resolve Specialization within Program
    const availableSpecs = getSpecializationsForProgram(streamToSet, degreeToSet);
    const rawSpec = student?.specialization || student?.branch || "";
    const foundSpec = availableSpecs.find(
      (s) => s.toLowerCase() === rawSpec.toLowerCase()
    );

    let specToSet = availableSpecs[0] || "Other";
    let customSpecVal = "";

    if (foundSpec) {
      specToSet = foundSpec;
    } else if (rawSpec) {
      specToSet = "Other";
      customSpecVal = rawSpec;
    }

    setEditSpecialization(specToSet);
    setCustomSpecialization(customSpecVal);

    setIsEditProfileOpen(true);
  };

  const handleStreamChange = (newStream: string) => {
    setEditAcademicStream(newStream);
    if (newStream === "Other") {
      setCustomStream("");
      setEditDegree("Other");
      setCustomDegree("");
      setEditSpecialization("Other");
      setCustomSpecialization("");
    } else {
      setCustomStream("");
      const progs = getProgramsForStream(newStream);
      const firstProg = progs[0]?.name || "Other";
      setEditDegree(firstProg);
      setCustomDegree("");

      const specs = getSpecializationsForProgram(newStream, firstProg);
      const firstSpec = specs[0] || "Other";
      setEditSpecialization(firstSpec);
      setCustomSpecialization("");
    }
  };

  const handleDegreeChange = (newDegree: string) => {
    setEditDegree(newDegree);
    if (newDegree === "Other") {
      setCustomDegree("");
      setEditSpecialization("Other");
      setCustomSpecialization("");
    } else {
      setCustomDegree("");
      const specs = getSpecializationsForProgram(editAcademicStream, newDegree);
      const firstSpec = specs[0] || "Other";
      setEditSpecialization(firstSpec);
      setCustomSpecialization("");
    }
  };

  const handleSpecializationChange = (newSpec: string) => {
    setEditSpecialization(newSpec);
    if (newSpec !== "Other") {
      setCustomSpecialization("");
    }
  };

  // Skills derived directly from live student profile (single source of truth)
  const skillsList = student?.skills ?? [];

  // Add Project Modal
  const [isAddProjectOpen, setIsAddProjectOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTech, setNewTech] = useState("");
  const [newType, setNewType] = useState<ProjectType>("Personal");
  const [newLiveUrl, setNewLiveUrl] = useState("");
  const [newDocumentUrl, setNewDocumentUrl] = useState("");
  const [newGithubUrl, setNewGithubUrl] = useState("");

  // Add Certification Modal
  const [isAddCertOpen, setIsAddCertOpen] = useState(false);
  const [newCertName, setNewCertName] = useState("");
  const [newCertOrg, setNewCertOrg] = useState("");
  const [newCertDate, setNewCertDate] = useState("");
  const [newCertId, setNewCertId] = useState("");
  const [newCertUrl, setNewCertUrl] = useState("");

  // Resume & Certifications derived directly from student profile
  const resumeFile = student?.resume ?? null;
  const certificationsList = student?.certifications ?? [];

  const profileTabs = [
    { id: "overview", label: "Overview" },
    { id: "projects", label: `Projects (${projects.length})` },
    { id: "resume", label: "Resume & Documents" },
    { id: "certifications", label: `Certifications (${certificationsList.length})` },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();

    const finalStream =
      editAcademicStream === "Other"
        ? customStream.trim() || "Other"
        : editAcademicStream;

    const finalDegree =
      editDegree === "Other"
        ? customDegree.trim() || "Other"
        : editDegree;

    const finalSpecialization =
      editSpecialization === "Other"
        ? customSpecialization.trim() || "Other"
        : editSpecialization;

    if (editAcademicStream === "Other" && !customStream.trim()) {
      error("Please specify your custom academic stream.");
      return;
    }
    if (editDegree === "Other" && !customDegree.trim()) {
      error("Please specify your custom degree / program.");
      return;
    }
    if (editSpecialization === "Other" && !customSpecialization.trim()) {
      error("Please specify your custom specialization / branch.");
      return;
    }

    const validation = isValidAcademicCombination(finalStream, finalDegree, finalSpecialization);
    if (!validation.isValid) {
      error(validation.reason || "Invalid academic hierarchy combination.");
      return;
    }

    updateStudentProfile({
      name: editName.trim(),
      headline: editHeadline.trim(),
      bio: editBio.trim(),
      location: editLocation.trim(),
      university: editUniversity.trim(),
      academicStream: finalStream,
      degree: finalDegree,
      branch: finalSpecialization,
      specialization: finalSpecialization,
      graduationYear: Number(editGradYear) || 2026,
      cgpa: editCgpa.trim(),
      yearOfStudy: editYearOfStudy.trim(),
      skills: skillsList,
      socialLinks: {
        ...(student?.socialLinks || {}),
        github: editGithub.trim() || undefined,
        linkedin: editLinkedin.trim() || undefined,
        portfolio: editPortfolio.trim() || undefined,
      },
    });
    setIsEditProfileOpen(false);
    success("Profile details updated successfully!");
  };

  const handleResumeFileUpload = (file?: File | null) => {
    const fallbackSlug = (student?.name || "Student").trim().replace(/\s+/g, "_");
    const fileName = file?.name || `${fallbackSlug}_Resume_2026.pdf`;
    const fileSize = file
      ? `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`
      : "1.2 MB";

    updateStudentProfile({
      resume: {
        fileName,
        fileSize,
        uploadedAt: "Just now",
        url: "#",
      },
    });
    success("Resume saved to your profile!");
  };

  const handleAddCertification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCertName.trim() || !newCertOrg.trim()) return;

    const nextCert: Certification = {
      id: `cert_${Date.now()}`,
      name: newCertName.trim(),
      issuingOrganization: newCertOrg.trim(),
      issueDate: newCertDate.trim() || "Feb 2026",
      credentialId: newCertId.trim(),
      credentialUrl: newCertUrl.trim(),
    };

    updateStudentProfile({
      certifications: [nextCert, ...certificationsList],
    });
    setIsAddCertOpen(false);
    setNewCertName("");
    setNewCertOrg("");
    setNewCertDate("");
    setNewCertId("");
    setNewCertUrl("");
    success("Certification added to profile!");
  };

  const handleRemoveCertification = (certId: string) => {
    updateStudentProfile({
      certifications: certificationsList.filter((c) => c.id !== certId),
    });
    info("Certification removed from profile");
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    addProject({
      title: newTitle.trim(),
      description: newDesc.trim() || "Proof-of-work project demonstrating domain methodology and outcomes.",
      technologies: newTech
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      tools: newTech
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      date: "Feb 2026",
      type: newType,
      liveUrl: newLiveUrl.trim() || undefined,
      documentUrl: newDocumentUrl.trim() || undefined,
      githubUrl: newGithubUrl.trim() || undefined,
      featured: true,
    });

    setIsAddProjectOpen(false);
    setNewTitle("");
    setNewDesc("");
    setNewTech("");
    setNewLiveUrl("");
    setNewDocumentUrl("");
    setNewGithubUrl("");
  };

  return (
    <RoleGuard allowedRole="student">
      <div className="space-y-8">
      {/* Profile Banner & Header Card */}
      <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
        {/* Decorative Top Gradient Banner */}
        <div className="h-28 sm:h-44 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-800 text-white relative">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 max-w-[calc(100%-1.5rem)]">
            <Badge variant="emerald" size="sm" className="font-semibold shadow-xs truncate max-w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1 shrink-0" />
              <span className="truncate">Open to Summer 2026 Internships</span>
            </Badge>
          </div>
        </div>

        {/* Profile Info Row */}
        <div className="px-4 sm:px-8 pb-5 sm:pb-8 pt-0 relative flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 -mt-12 sm:-mt-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3.5 sm:gap-6 min-w-0 w-full sm:w-auto">
            <Avatar
              src={student?.avatar}
              name={student?.name || "Student"}
              size="xl"
              isOnline={true}
              className="rounded-full ring-4 ring-card shrink-0"
            />
            <div className="space-y-1 min-w-0 w-full">
              <h1 className="text-xl sm:text-3xl font-extrabold text-foreground tracking-tight break-words">
                {student?.name || "Student Profile"}
              </h1>
              {student?.headline && (
                <p className="text-xs sm:text-sm text-muted-foreground font-medium break-words">
                  {student.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
                {student?.university && (
                  <span className="flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {student.university}
                    {student.graduationYear ? ` '${String(student.graduationYear).slice(-2)}` : ""}
                  </span>
                )}
                {student?.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {student.location}
                  </span>
                )}
                {student?.cgpa && (
                  <span className="flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    GPA: {student.cgpa}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto justify-center"
              onClick={handleOpenEditModal}
              leftIcon={<Edit3 className="w-4 h-4" />}
            >
              Edit Profile
            </Button>
          </div>
        </div>
      </div>

      {/* Profile Strength Card (Single Source of Truth via getProfileStrength) */}
      {isStrengthLoading ? (
        <Card className="p-5 sm:p-6 border-border/80 bg-card space-y-3 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-5 w-14 rounded-full bg-muted" />
          </div>
          <div className="w-full h-2.5 rounded-full bg-muted" />
        </Card>
      ) : (
        hasStrengthData &&
        profileStrength !== null && (
          <Card className="p-5 sm:p-6 border-border/80 bg-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  {isProfileComplete ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">Profile Strength</h2>
                  <p className="text-xs text-muted-foreground">
                    {isProfileComplete
                      ? "All core sections completed for maximum recruiter visibility."
                      : "Complete missing sections below to strengthen your candidate profile."}
                  </p>
                </div>
              </div>

              {isProfileComplete ? (
                <Badge variant="emerald" size="sm" className="font-semibold w-fit">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Complete
                </Badge>
              ) : (
                <span className="text-base font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                  {profileStrength}%
                </span>
              )}
            </div>

            <div
              className="w-full h-2.5 rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-label="Profile Strength"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={profileStrength}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isProfileComplete
                    ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                    : "bg-gradient-to-r from-blue-600 to-blue-400"
                }`}
                style={{ width: `${profileStrength}%` }}
              />
            </div>

            {!isProfileComplete && (
              <div className="flex flex-wrap gap-2 pt-1">
                {strengthBreakdown
                  .filter((item) => !item.completed)
                  .slice(0, 4)
                  .map((item) => {
                    const remainingPoints = Math.max(1, Math.round(item.weight - item.earned));
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.tabTarget === "profile") {
                            handleOpenEditModal();
                          } else {
                            handleTabChange(item.tabTarget);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-blue-500/10 border border-border/70 hover:border-blue-500/30 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
                        title={item.hint}
                      >
                        <Plus className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        <span>{item.label}</span>
                        <span className="text-blue-600 dark:text-blue-400 font-bold">
                          +{remainingPoints}%
                        </span>
                      </button>
                    );
                  })}
              </div>
            )}
          </Card>
        )
      )}

      <Suspense fallback={null}>
        <ProfileTabQuerySync onSyncTab={setActiveTab} />
      </Suspense>

      {/* Profile Section Tabs */}
      <Tabs tabs={profileTabs} activeTab={activeTab} onChange={handleTabChange} />

      {/* Tab 1: Overview & Skills */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bio & Details (7 cols) */}
          <div className="lg:col-span-7 min-w-0 space-y-6">
            <Card className="p-4 sm:p-6 border-border/80 bg-card space-y-3">
              <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
                About Me
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {student?.bio?.trim()
                  ? student.bio
                  : "No bio added yet. Click Edit Profile to tell recruiters about your goals and experience."}
              </p>
            </Card>

            <Card className="p-4 sm:p-6 border-border/80 bg-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
                  Academic Background
                </h3>
                {student?.academicStream && (
                  <Badge variant="purple" size="sm">
                    {student.academicStream}
                  </Badge>
                )}
              </div>
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-4 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="font-bold text-base text-foreground flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{student?.university || "Add your university"}</span>
                    </div>
                    <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {student?.degree || "Add degree"}{" "}
                      {(student?.specialization || student?.branch) && (
                        <span className="text-muted-foreground font-normal">
                          • {student?.specialization || student?.branch}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2 pt-0.5">
                      {student?.yearOfStudy && <span>{student.yearOfStudy}</span>}
                      {student?.graduationYear && (
                        <>
                          {student?.yearOfStudy && <span>•</span>}
                          <span>Graduation: {student.graduationYear}</span>
                        </>
                      )}
                      {student?.cgpa && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-foreground">CGPA: {student.cgpa}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <Badge variant="secondary" size="sm" className="self-start sm:self-auto">
                    {student?.academicLevel || "Undergraduate"}
                  </Badge>
                </div>
              </div>
            </Card>
          </div>

          {/* Skills & External Profiles (5 cols) */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            {/* Skills Dashboard Link Card */}
            <Card className="p-4 sm:p-5 border-border/80 bg-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-blue-500" />
                  <span>Skills &amp; Competencies</span>
                </h3>
                <Link
                  href="/dashboard/skills"
                  className="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline"
                >
                  <span>Open Dashboard</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your verified competencies, proof items, and assessment benchmarks are managed in the dedicated Skills Dashboard.
              </p>
              <div className="pt-1">
                <Link
                  href="/dashboard/skills"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Manage Verified Skills</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </Card>

            {/* External Profiles Card */}
            <Card className="p-4 sm:p-6 border-border/80 bg-card space-y-3">
              <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
                Profiles &amp; Portfolios
              </h3>
              <div className="space-y-2 text-xs">
                {student?.socialLinks?.github && (
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Github className="w-4 h-4 text-foreground shrink-0" />
                      <span className="font-medium truncate">{student.socialLinks.github.replace("https://", "")}</span>
                    </div>
                    <Badge variant="secondary" size="sm" className="shrink-0">GitHub</Badge>
                  </div>
                )}
                {student?.socialLinks?.linkedin && (
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Linkedin className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="font-medium truncate">{student.socialLinks.linkedin.replace("https://", "")}</span>
                    </div>
                    <Badge variant="secondary" size="sm" className="shrink-0">LinkedIn</Badge>
                  </div>
                )}
                {student?.socialLinks?.portfolio && (
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="font-medium truncate">{student.socialLinks.portfolio.replace("https://", "")}</span>
                    </div>
                    <Badge variant="emerald" size="sm" className="shrink-0">Portfolio</Badge>
                  </div>
                )}
                {!student?.socialLinks?.github &&
                  !student?.socialLinks?.linkedin &&
                  !student?.socialLinks?.portfolio && (
                    <p className="text-xs text-muted-foreground italic">
                      No external profiles added yet. Edit profile to link your portfolio or professional pages.
                    </p>
                  )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Projects */}
      {activeTab === "projects" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-foreground">Proof-of-Work &amp; Projects</h2>
              <p className="text-xs text-muted-foreground">
                Demonstrated practical work across technical prototypes, business cases, clinical research, design portfolios, and leadership.
              </p>
            </div>
            <Button
              variant="gradient"
              size="sm"
              className="w-full sm:w-auto shrink-0"
              onClick={() => setIsAddProjectOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add Project
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {projects.map((proj) => (
              <Card
                key={proj.id}
                hoverEffect
                className="p-4 sm:p-6 border-border/80 bg-card flex flex-col justify-between space-y-4 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <Badge variant="purple" size="sm" className="mb-1.5">
                        {proj.type}
                      </Badge>
                      <h3 className="font-bold text-base text-foreground break-words">
                        {proj.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => removeProject(proj.id)}
                      className="text-muted-foreground hover:text-rose-500 p-1 transition-colors shrink-0"
                      title="Remove project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
                    {proj.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(proj.technologies || proj.tools || []).map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-muted text-[11px] font-medium text-foreground/80 border border-border/40"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{proj.date}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    {proj.documentUrl && (
                      <a
                        href={proj.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" /> Report / Doc
                      </a>
                    )}
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Live Demo
                      </a>
                    )}
                    {proj.githubUrl && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 hover:text-foreground"
                      >
                        <Github className="w-3.5 h-3.5" /> Code
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Resume & Documents */}
      {activeTab === "resume" && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-foreground">Resume Management</h2>
            <p className="text-xs text-muted-foreground">
              Your resume is automatically attached when applying to Fast-Track internships.
            </p>
          </div>

          <input
            ref={resumeInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) {
                handleResumeFileUpload(selected);
              }
              e.target.value = "";
            }}
          />

          {resumeFile ? (
            <Card className="p-4 sm:p-6 border-border/80 bg-card space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-foreground truncate">
                      {resumeFile.fileName}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {resumeFile.fileSize} • {resumeFile.uploadedAt}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Download className="w-4 h-4" />}
                    onClick={() => success("Downloading resume preview...")}
                  >
                    Download
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      updateStudentProfile({ resume: null });
                      info("Resume removed");
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>

              {/* Drag-and-drop replace zone */}
              <div
                onClick={() => resumeInputRef.current?.click()}
                className="p-8 border-2 border-dashed border-border hover:border-blue-500 rounded-2xl bg-card hover:bg-blue-500/5 transition-all text-center cursor-pointer flex flex-col items-center justify-center group"
              >
                <UploadCloud className="w-8 h-8 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
                <div className="text-xs sm:text-sm font-semibold text-foreground">
                  Click to replace current resume file
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Supports PDF or DOCX up to 5MB
                </p>
              </div>
            </Card>
          ) : (
            <Card className="p-10 border-dashed border-border bg-card text-center space-y-4">
              <UploadCloud className="w-10 h-10 text-muted-foreground mx-auto" />
              <div>
                <h3 className="font-bold text-sm text-foreground">No Resume Uploaded</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload a PDF resume to enable 1-click internship applications.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="gradient"
                  size="sm"
                  onClick={() => resumeInputRef.current?.click()}
                >
                  Choose Resume File
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleResumeFileUpload()}
                >
                  Use Default Resume
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Tab 4: Certifications */}
      {activeTab === "certifications" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-foreground">Verified Certifications</h2>
              <p className="text-xs text-muted-foreground">
                Official credentials issued by industry organizations and academic institutions.
              </p>
            </div>
            <Button
              variant="gradient"
              size="sm"
              className="w-full sm:w-auto shrink-0"
              onClick={() => setIsAddCertOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add Certification
            </Button>
          </div>

          {certificationsList.length === 0 ? (
            <Card className="p-10 border-dashed border-border bg-card text-center space-y-3">
              <Award className="w-10 h-10 text-muted-foreground mx-auto" />
              <div>
                <h3 className="font-bold text-sm text-foreground">No Certifications Added</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Add verified industry certificates or academic credentials to boost your Profile Strength.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddCertOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add Certification
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {certificationsList.map((cert) => (
                <Card key={cert.id} className="p-4 sm:p-6 border-border/80 bg-card space-y-3 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-sm text-foreground break-words">{cert.name}</h3>
                        <p className="text-xs text-muted-foreground break-words">{cert.issuingOrganization}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="emerald" size="sm">Verified</Badge>
                      <button
                        type="button"
                        onClick={() => handleRemoveCertification(cert.id)}
                        className="text-muted-foreground hover:text-rose-500 p-1 transition-colors"
                        title="Remove certification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1 pt-1">
                    <div>
                      Issued: {cert.issueDate}
                      {cert.credentialId ? ` • Credential ID: ${cert.credentialId}` : ""}
                    </div>
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 dark:text-blue-400 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        Verify Credential <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="Edit Student Profile"
        description="Update your academic credentials, specialization, public headline, and bio."
        maxWidth="xl"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Input
              label="Headline"
              placeholder="e.g. Biotechnology Junior @ Johns Hopkins"
              value={editHeadline}
              onChange={(e) => setEditHeadline(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="University / Institution"
              placeholder="e.g. Stanford University"
              value={editUniversity}
              onChange={(e) => setEditUniversity(e.target.value)}
              required
            />
            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Academic Stream
              </label>
              <select
                value={editAcademicStream}
                onChange={(e) => handleStreamChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-card dark:bg-[#161924] border border-border dark:border-[#2a3042] text-xs text-foreground dark:text-slate-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 font-medium cursor-pointer transition-colors"
              >
                {ACADEMIC_HIERARCHY.map((st) => (
                  <option key={st.id} value={st.name} className="bg-card text-foreground dark:bg-[#161924] dark:text-slate-100">
                    {st.name}
                  </option>
                ))}
              </select>
              {editAcademicStream === "Other" && (
                <input
                  type="text"
                  placeholder="Enter custom academic stream..."
                  value={customStream}
                  onChange={(e) => setCustomStream(e.target.value)}
                  className="w-full mt-2 h-9 px-3 rounded-xl bg-card dark:bg-[#161924] border border-border dark:border-[#2a3042] text-xs text-foreground dark:text-slate-100 placeholder:text-muted-foreground/60 dark:placeholder:text-slate-400/75 focus:outline-none focus:border-blue-500"
                  required
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Degree / Program
              </label>
              <select
                value={editDegree}
                onChange={(e) => handleDegreeChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-card dark:bg-[#161924] border border-border dark:border-[#2a3042] text-xs text-foreground dark:text-slate-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 font-medium cursor-pointer transition-colors"
              >
                {getProgramsForStream(editAcademicStream).map((deg) => (
                  <option key={deg.id} value={deg.name} className="bg-card text-foreground dark:bg-[#161924] dark:text-slate-100">
                    {deg.name}
                  </option>
                ))}
              </select>
              {editDegree === "Other" && (
                <input
                  type="text"
                  placeholder="Enter custom degree..."
                  value={customDegree}
                  onChange={(e) => setCustomDegree(e.target.value)}
                  className="w-full mt-2 h-9 px-3 rounded-xl bg-card dark:bg-[#161924] border border-border dark:border-[#2a3042] text-xs text-foreground dark:text-slate-100 placeholder:text-muted-foreground/60 dark:placeholder:text-slate-400/75 focus:outline-none focus:border-blue-500"
                  required
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Specialization / Branch / Field
              </label>
              <select
                value={editSpecialization}
                onChange={(e) => handleSpecializationChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-card dark:bg-[#161924] border border-border dark:border-[#2a3042] text-xs text-foreground dark:text-slate-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 font-medium cursor-pointer transition-colors"
              >
                {getSpecializationsForProgram(editAcademicStream, editDegree).map((spec) => (
                  <option key={spec} value={spec} className="bg-card text-foreground dark:bg-[#161924] dark:text-slate-100">
                    {spec}
                  </option>
                ))}
              </select>
              {editSpecialization === "Other" && (
                <input
                  type="text"
                  placeholder="Enter custom specialization/branch..."
                  value={customSpecialization}
                  onChange={(e) => setCustomSpecialization(e.target.value)}
                  className="w-full mt-2 h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-blue-500"
                  required
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Year of Study"
              placeholder="e.g. Junior (3rd Year)"
              value={editYearOfStudy}
              onChange={(e) => setEditYearOfStudy(e.target.value)}
            />
            <Input
              label="Graduation Year"
              type="number"
              value={editGradYear}
              onChange={(e) => setEditGradYear(Number(e.target.value))}
              required
            />
            <Input
              label="CGPA / Score"
              placeholder="e.g. 3.92 / 4.0 or 9.4 / 10"
              value={editCgpa}
              onChange={(e) => setEditCgpa(e.target.value)}
            />
          </div>

          <Input
            label="Location"
            value={editLocation}
            onChange={(e) => setEditLocation(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
              Bio
            </label>
            <textarea
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="w-full p-3 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="GitHub URL"
              placeholder="https://github.com/username"
              value={editGithub}
              onChange={(e) => setEditGithub(e.target.value)}
            />
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              value={editLinkedin}
              onChange={(e) => setEditLinkedin(e.target.value)}
            />
            <Input
              label="Portfolio URL"
              placeholder="https://yourportfolio.dev"
              value={editPortfolio}
              onChange={(e) => setEditPortfolio(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditProfileOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="gradient" size="sm">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Certification Modal */}
      <Modal
        isOpen={isAddCertOpen}
        onClose={() => setIsAddCertOpen(false)}
        title="Add Certification"
        description="Add verified industry certificates, licenses, or academic credentials."
        maxWidth="lg"
      >
        <form onSubmit={handleAddCertification} className="space-y-4">
          <Input
            label="Certification Name"
            placeholder="e.g. AWS Certified Solutions Architect – Associate"
            value={newCertName}
            onChange={(e) => setNewCertName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Issuing Organization"
              placeholder="e.g. Amazon Web Services"
              value={newCertOrg}
              onChange={(e) => setNewCertOrg(e.target.value)}
              required
            />
            <Input
              label="Issue Date"
              placeholder="e.g. Jan 2025"
              value={newCertDate}
              onChange={(e) => setNewCertDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Credential ID (Optional)"
              placeholder="e.g. AWS-SAA-8492041"
              value={newCertId}
              onChange={(e) => setNewCertId(e.target.value)}
            />
            <Input
              label="Verification URL (Optional)"
              placeholder="https://..."
              value={newCertUrl}
              onChange={(e) => setNewCertUrl(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsAddCertOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="gradient" size="sm">
              Add Certification
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Project Modal */}
      <Modal
        isOpen={isAddProjectOpen}
        onClose={() => setIsAddProjectOpen(false)}
        title="Add Proof-of-Work &amp; Project"
        description="Showcase practical case studies, research papers, software, clinical initiatives, or creative portfolios."
        maxWidth="xl"
      >
        <form onSubmit={handleCreateProject} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <Input
            label="Project / Work Title"
            placeholder="e.g. M&A Strategic Valuation / CRISPR Analysis / PulseFlow"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
              Project Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto p-1 border border-border/60 rounded-xl bg-muted/30">
              {(
                [
                  "Personal",
                  "Hackathon",
                  "Capstone",
                  "Open Source",
                  "Business Project",
                  "Research Project",
                  "Healthcare Project",
                  "Clinical Experience",
                  "Design Project",
                  "Marketing Project",
                  "Case Study",
                  "Academic Project",
                  "Creative Work",
                  "Leadership",
                  "Volunteer Work",
                  "Other",
                ] as const
              ).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setNewType(type)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border text-center transition-colors ${
                    newType === type
                      ? "bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400 font-semibold"
                      : "border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Tools, Methodologies or Technologies"
            placeholder="e.g. Financial Modeling, DCF, Excel OR PCR, Western Blot OR React, Node.js OR Figma, Typography"
            value={newTech}
            onChange={(e) => setNewTech(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Live Demo / Deliverable URL (Optional)"
              placeholder="https://mywork.com or demo link"
              value={newLiveUrl}
              onChange={(e) => setNewLiveUrl(e.target.value)}
            />
            <Input
              label="Report / Publication / Document URL (Optional)"
              placeholder="https://researchgate.net or PDF doc"
              value={newDocumentUrl}
              onChange={(e) => setNewDocumentUrl(e.target.value)}
            />
          </div>

          <Input
            label="Repository / Artifact Link (Optional)"
            placeholder="https://github.com/username/project (Optional for all)"
            value={newGithubUrl}
            onChange={(e) => setNewGithubUrl(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
              Description / Abstract
            </label>
            <textarea
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Summarize the core problem, methodology applied, and demonstrated outcomes."
              className="w-full p-3 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsAddProjectOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="gradient" size="sm">
              Add Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
    </RoleGuard>
  );
}

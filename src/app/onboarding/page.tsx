"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Loader2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  UploadCloud,
  IdCard,
  Receipt,
  User,
  GraduationCap,
  Mail,
  Phone,
  Globe,
  Github,
  Linkedin,
  ShieldCheck,
  Building,
  BookOpen,
  Calendar,
  X,
  RefreshCw,
  Camera,
  Info,
  Check,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { StudentProfile, VerificationType, VerificationStatus } from "@/types";
import { isUniversityEmail } from "@/lib/utils";
import { StudentVerificationFailureModal } from "@/components/documents/StudentVerificationFailureModal";
import { ManualReviewConfirmationModal } from "@/components/documents/ManualReviewConfirmationModal";
import { ManualReviewSuccessModal } from "@/components/documents/ManualReviewSuccessModal";
import {
  ACADEMIC_HIERARCHY,
  getProgramsForStream,
  getSpecializationsForProgram,
} from "@/data/academic-hierarchy";
import {
  getOnboardingStepStates,
  isProfileStepCompleted,
  isStudentVerificationApproved,
  OnboardingView,
  RequestedOnboardingStep,
  resolveAllowedOnboardingView,
} from "@/lib/onboarding-workflow";

const POPULAR_SKILLS = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "FastAPI",
  "PostgreSQL",
  "Docker",
  "Tailwind CSS",
  "Git",
  "Java",
  "C++",
  "AWS",
  "Figma",
  "Machine Learning",
  "Data Analysis",
];

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
];

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    role,
    isAuthenticated,
    isLoaded,
    updateStudentProfile,
    submitStudentVerification,
    requestManualReview,
    reviewVerification,
    resetVerificationForResubmission,
    refreshUserSession,
  } = useAuth();
  const { success, error: toastError, info } = useToast();

  const normalizedRole = (user?.role || role || "").toUpperCase();
  const isStudentRole = normalizedRole === "STUDENT";
  const student = user && isStudentRole ? (user as StudentProfile) : null;
  const isUniEmail = student ? (student.hasUniversityEmail ?? isUniversityEmail(student.email)) : false;

  // Multi-step conceptual flow:
  // Step 1: Account (Done)
  // Step 2: Verification (Mandatory before Step 3)
  // Step 3: Complete Profile (Academic details, skills, resume, links)
  // Step 4: Overview & Workspace Ready
  //
  // Default safely to Step 2 ("verify_options") until backend eligibility resolves.
  const [currentView, setCurrentView] = useState<OnboardingView>("verify_options");

  // Automated Verification State
  const [verifyingStage, setVerifyingStage] = useState<"IDLE" | "PROCESSING" | "SUCCESS">("IDLE");
  const [processingStep, setProcessingStep] = useState<number>(1);
  const [isFailureModalOpen, setIsFailureModalOpen] = useState(false);
  const [isConfirmManualModalOpen, setIsConfirmManualModalOpen] = useState(false);
  const [isSuccessManualModalOpen, setIsSuccessManualModalOpen] = useState(false);
  const [lastUploadedDoc, setLastUploadedDoc] = useState<{ id?: string; name: string; size?: string } | null>(null);
  const [failureReason, setFailureReason] = useState<string>("");

  // Form State: Profile Details
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [academicStream, setAcademicStream] = useState("Engineering & Technology");
  const [degree, setDegree] = useState("B.Tech");
  const [specialization, setSpecialization] = useState("Computer Science & Engineering");
  const [yearOfStudy, setYearOfStudy] = useState("1st Year");
  const [graduationYear, setGraduationYear] = useState<number>(new Date().getFullYear() + 4);
  const [skills, setSkills] = useState<string[]>(["TypeScript", "React"]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState(PRESET_AVATARS[0]);
  const [bio, setBio] = useState("");
  const [headline, setHeadline] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [portfolio, setPortfolio] = useState("");

  // Resume Upload State
  const [resumeData, setResumeData] = useState<{
    fileName: string;
    fileSize: string;
    uploadedAt: string;
    url?: string;
  } | null>(null);

  // Form State: Verification (For students without university email)
  const [verificationType, setVerificationType] = useState<VerificationType>("payment_receipt");
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    size: string;
    url: string;
    rawFile?: File;
  } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Form State: Personal Email (For ID card flow)
  const [personalEmail, setPersonalEmail] = useState("");
  const [personalEmailError, setPersonalEmailError] = useState("");

  // Admin Review Simulator State
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");
  const [showAdminReviewTools, setShowAdminReviewTools] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  // Sync state on load & determine initial view
  useEffect(() => {
    if (isLoaded && !isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (isLoaded && isAuthenticated && !isStudentRole) {
      if (normalizedRole === "RECRUITER" || normalizedRole === "COMPANY_ADMIN") {
        router.replace("/dashboard/recruiter");
      } else if (
        normalizedRole === "COLLEGE_ADMIN" ||
        normalizedRole === "COLLEGE_PLACEMENT_OFFICER"
      ) {
        router.replace("/college/dashboard");
      } else if (
        normalizedRole === "PLATFORM_ADMIN" ||
        normalizedRole === "SUPER_ADMIN" ||
        normalizedRole === "VERIFICATION_OFFICER"
      ) {
        router.replace("/admin");
      } else {
        router.replace("/dashboard");
      }
      return;
    }

    if (student) {
      setName(student.name || "");
      setUniversity(student.university || "");
      if (student.academicStream) setAcademicStream(student.academicStream);
      if (student.degree) setDegree(student.degree);
      if (student.specialization || student.branch)
        setSpecialization(student.specialization || student.branch);
      if (student.yearOfStudy) setYearOfStudy(student.yearOfStudy);
      if (student.graduationYear) setGraduationYear(student.graduationYear);
      if (student.skills && student.skills.length > 0) setSkills(student.skills);
      if (student.phone) setPhone(student.phone);
      if (student.avatar) setAvatar(student.avatar);
      if (student.bio) setBio(student.bio);
      if (student.headline) setHeadline(student.headline);
      if (student.resume) setResumeData(student.resume);
      if (student.socialLinks?.github) setGithub(student.socialLinks.github);
      if (student.socialLinks?.linkedin) setLinkedin(student.socialLinks.linkedin);
      if (student.socialLinks?.portfolio) setPortfolio(student.socialLinks.portfolio);
      if (student.personalEmail) setPersonalEmail(student.personalEmail);

      const stepParam = searchParams.get("step");
      const requestedStep: RequestedOnboardingStep =
        stepParam === "verification" || stepParam === "profile" || stepParam === "overview"
          ? stepParam
          : null;

      const allowedView = resolveAllowedOnboardingView(student, requestedStep);
      setCurrentView((prev) => {
        // Preserve in-progress sub-step for ID card personal email while unverified
        if (
          allowedView === "verify_options" &&
          prev === "verify_personal_email" &&
          !isStudentVerificationApproved(student)
        ) {
          return prev;
        }
        return allowedView;
      });

      const expectedStepParam =
        allowedView === "verify_options" || allowedView === "verify_personal_email"
          ? "verification"
          : allowedView;
      if (requestedStep && requestedStep !== expectedStepParam) {
        router.replace(`/onboarding?step=${expectedStepParam}`);
      }
    }
  }, [student, isLoaded, isAuthenticated, isStudentRole, normalizedRole, router, searchParams]);

  // Derived programs & specializations based on selected stream
  const availablePrograms = getProgramsForStream(academicStream);
  const availableSpecializations = getSpecializationsForProgram(academicStream, degree);

  const handleStreamChange = (streamName: string) => {
    setAcademicStream(streamName);
    const programs = getProgramsForStream(streamName);
    const firstProg = programs[0]?.name || "Other";
    setDegree(firstProg);
    const specs = getSpecializationsForProgram(streamName, firstProg);
    setSpecialization(specs[0] || "General");
  };

  const handleDegreeChange = (degreeName: string) => {
    setDegree(degreeName);
    const specs = getSpecializationsForProgram(academicStream, degreeName);
    setSpecialization(specs[0] || "General");
  };

  // Skill Management
  const handleAddSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
    }
    setNewSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  // Resume File Upload
  const handleResumeFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(pdf|doc|docx)$/i)) {
      toastError("Please upload a valid PDF or DOCX file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toastError("Resume file size must be less than 10 MB");
      return;
    }

    const sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    setResumeData({
      fileName: file.name,
      fileSize: sizeStr,
      uploadedAt: "Uploaded just now",
      url: URL.createObjectURL(file),
    });

    // Trigger non-blocking server upload & Resume DNA background analysis
    if (student?.id) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", student.id);
      fetch("/api/resume/upload", {
        method: "POST",
        body: formData,
      }).catch((err) => {
        console.warn("Background resume analysis trigger notice:", err);
      });
    }

    success(`Resume "${file.name}" attached successfully. Resume DNA analysis is processing in the background.`);
  };

  // Verification Document Selection & Validation
  const handleVerificationFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedMimeTypes = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];
    const isExtensionValid = !!file.name.match(/\.(pdf|jpg|jpeg|png|webp)$/i);

    if (!allowedMimeTypes.includes(file.type) && !isExtensionValid) {
      setUploadError("Invalid file type. Please upload a PDF, PNG, or JPG document.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File size exceeds 10 MB. Please upload a smaller document.");
      return;
    }

    const sizeStr =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    const previewUrl = URL.createObjectURL(file);

    setUploadedFile({
      name: file.name,
      size: sizeStr,
      url: previewUrl,
      rawFile: file,
    });
  };

  // Step 2 (Non-Uni) Action: Next Step from Document Upload
  const handleVerificationNext = () => {
    if (!uploadedFile) {
      setUploadError("Please select and upload a verification document to continue.");
      return;
    }

    if (verificationType === "student_id_card") {
      // Move to personal email sub-step
      setCurrentView("verify_personal_email");
    } else {
      // Start real Automated Verification flow
      startAutomatedVerification();
    }
  };

  // Step 2 (Non-Uni) Action: Personal Email Submission for ID Card Flow
  const handlePersonalEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPersonalEmailError("");

    if (!personalEmail.trim() || !personalEmail.includes("@") || !personalEmail.includes(".")) {
      setPersonalEmailError("Please enter a valid personal email address (e.g. name@gmail.com)");
      return;
    }

    if (personalEmail.trim().toLowerCase() === student?.email.toLowerCase()) {
      setPersonalEmailError(
        "Personal email should be different from your primary registration email."
      );
      return;
    }

    // Return to verify_options and start automated verification
    setCurrentView("verify_options");
    startAutomatedVerification(personalEmail.trim());
  };

  // Start Real Automated Verification Pipeline
  const startAutomatedVerification = async (customPersonalEmail?: string) => {
    if (!uploadedFile) return;

    // 1. Enter PROCESSING stage (Section 9 UI)
    setIsUploading(true);
    setVerifyingStage("PROCESSING");
    setProcessingStep(1);

    // Staged step animation for verification checkpoints
    const timer1 = setTimeout(() => setProcessingStep(2), 600);
    const timer2 = setTimeout(() => setProcessingStep(3), 1200);

    try {
      const res = await submitStudentVerification({
        verificationType,
        documentName: uploadedFile.name,
        documentSize: uploadedFile.size,
        documentUrl: uploadedFile.url,
        personalEmail: customPersonalEmail || personalEmail,
        file: uploadedFile.rawFile,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      setProcessingStep(3);

      setLastUploadedDoc({
        id: res.document?.id,
        name: uploadedFile.name,
        size: uploadedFile.size,
      });

      if (res.success && (res.status === "AUTO_VERIFIED" || res.verificationStatus === "approved")) {
        // AUTOMATIC SUCCESS (Section 10)
        setVerifyingStage("SUCCESS");
        setIsUploading(false);
      } else {
        // AUTOMATIC FAILURE (Section 11)
        // DO NOT redirect. DO NOT create manual review request.
        setVerifyingStage("IDLE");
        setIsUploading(false);
        setFailureReason(res.failureReason || "Student ID or institutional identifier could not be clearly detected from the document.");
        setIsFailureModalOpen(true);
      }
    } catch (err: any) {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setVerifyingStage("IDLE");
      setIsUploading(false);
      setFailureReason(err?.message || "Automated verification encountered an issue. You can try uploading again or request manual review.");
      setIsFailureModalOpen(true);
    }
  };

  // Upload Again Handler (Section 12)
  const handleUploadAgain = () => {
    setIsFailureModalOpen(false);
    setUploadedFile(null);
    setUploadError("");
    setVerifyingStage("IDLE");
  };

  // Open Request Manual Review Confirmation Modal (Section 13)
  const handleOpenManualReviewConfirm = () => {
    setIsFailureModalOpen(false);
    setIsConfirmManualModalOpen(true);
  };

  // Confirm Manual Review Request (Section 14 & 15)
  const handleConfirmManualReview = async () => {
    try {
      await requestManualReview({
        documentId: lastUploadedDoc?.id,
        reason: failureReason || "Automated verification unsuccessful. Student requested manual review.",
        documentName: lastUploadedDoc?.name || uploadedFile?.name,
        documentSize: lastUploadedDoc?.size || uploadedFile?.size,
      });

      setIsConfirmManualModalOpen(false);
      setIsSuccessManualModalOpen(true);
    } catch (err) {
      toastError("Failed to submit manual review request.");
    }
  };

  // Close Manual Review Success Modal and keep student on Step 2 until approved
  const handleManualReviewSuccessClose = () => {
    setIsSuccessManualModalOpen(false);
    setCurrentView("verify_options");
  };

  // Step 3 Action: Save Profile & Complete Onboarding
  const handleSaveProfileStep = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isStudentVerificationApproved(student)) {
      toastError("Student verification must be approved before completing your profile.");
      setCurrentView("verify_options");
      return;
    }

    if (!name.trim()) {
      toastError("Please enter your full name");
      return;
    }
    if (!university.trim()) {
      toastError("Please enter your university or college name");
      return;
    }
    if (skills.length === 0) {
      toastError("Please select or add at least one skill");
      return;
    }

    const generatedHeadline =
      headline.trim() ||
      `${degree || "Student"} in ${specialization || "Computer Science"} @ ${university}`;

    updateStudentProfile({
      name: name.trim(),
      university: university.trim(),
      academicStream,
      degree,
      specialization,
      branch: specialization,
      yearOfStudy,
      graduationYear: Number(graduationYear),
      skills,
      phone: phone.trim(),
      avatar,
      bio: bio.trim(),
      headline: generatedHeadline,
      resume: resumeData,
      socialLinks: {
        github: github.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
        portfolio: portfolio.trim() || undefined,
      },
      accountStatus: "profile_complete",
      onboardingCompleted: true,
    });

    success("Profile details saved successfully! Your onboarding is complete.");
    setCurrentView("overview");
  };

  // Resubmit handler if rejected
  const handleResubmit = () => {
    resetVerificationForResubmission();
    setUploadedFile(null);
    setUploadError("");
    setCurrentView("verify_options");
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <p className="text-xs text-muted-foreground font-medium">Loading workspace onboarding...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-center px-4">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <p className="text-xs text-muted-foreground font-medium">
            {!isAuthenticated ? "Redirecting to sign in..." : "Redirecting to your workspace..."}
          </p>
        </div>
      </div>
    );
  }

  const verifRequest = student?.verificationRequest;
  const currentVerificationStatus: VerificationStatus =
    student?.verificationStatus || "not_submitted";

  // Authoritative Stepper State derived from centralized onboarding workflow:
  const stepStates = getOnboardingStepStates(student);
  const step1Complete = stepStates.step1 === "COMPLETED";
  const step2Complete = stepStates.step2 === "COMPLETED";
  const step3Complete = stepStates.step3 === "COMPLETED";
  const step4Complete = stepStates.step4 === "COMPLETED";

  const enforcedView = resolveAllowedOnboardingView(
    student,
    currentView === "verify_options" || currentView === "verify_personal_email"
      ? "verification"
      : currentView,
    currentView
  );

  let activeStepNum = 2;
  if (enforcedView === "verify_options" || enforcedView === "verify_personal_email") {
    activeStepNum = 2;
  } else if (enforcedView === "profile") {
    activeStepNum = 3;
  } else if (enforcedView === "overview") {
    activeStepNum = 4;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-16 border-b border-border bg-card/60 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 to-blue-800 to-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <span className="font-black text-xs tracking-tight text-white select-none">CS</span>
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground">
              CommandSkill
            </span>
          </Link>
          <span className="hidden sm:inline-block text-border">|</span>
          <span className="hidden sm:inline-block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Student Onboarding
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden md:inline">
            Logged in as <strong className="text-foreground">{student?.email}</strong>
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Conceptual Progress / Step Indicator: Step 1 Account -> Step 2 Verification -> Step 3 Profile -> Step 4 Complete */}
        <div className="p-4 sm:p-6 rounded-2xl bg-card border border-border shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Step {activeStepNum} of 4:{" "}
                {activeStepNum === 1 && "Account Created"}
                {activeStepNum === 2 && "Student Verification"}
                {activeStepNum === 3 && "Complete Profile"}
                {activeStepNum === 4 && "Onboarding Complete"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeStepNum === 2 &&
                  "Verify your student status using your institutional email, fee receipt, or college ID card."}
                {activeStepNum === 3 &&
                  "Provide your academic details, skills, and resume so top companies can discover you."}
                {activeStepNum === 4 &&
                  "Your profile is configured and ready for the student workspace."}
              </p>
            </div>
            <Badge variant="lavender" size="sm" className="font-bold">
              {activeStepNum === 2 && (isUniEmail ? "50% Done" : "25% Done")}
              {activeStepNum === 3 && "75% Done"}
              {activeStepNum === 4 && "100% Done"}
            </Badge>
          </div>

          {/* Stepper bar */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {[
              { num: 1, label: "Account", completed: step1Complete, active: false },
              {
                num: 2,
                label: isUniEmail ? "Email Verified" : "Verification",
                completed: step2Complete && activeStepNum > 2,
                active: activeStepNum === 2,
              },
              {
                num: 3,
                label: "Profile",
                completed: step3Complete && activeStepNum > 3,
                active: activeStepNum === 3,
              },
              {
                num: 4,
                label: "Complete",
                completed: step4Complete,
                active: activeStepNum === 4,
              },
            ].map((step) => {
              const isDone = step.completed;
              const isActive = step.active;
              return (
                <div key={step.num} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isDone || isActive
                        ? "bg-primary"
                        : "bg-muted"
                    }`}
                  />
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                        isDone
                          ? "bg-blue-600 text-white"
                          : isActive
                          ? "bg-blue-600/20 text-blue-600 border border-blue-600/30"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5" /> : step.num}
                    </span>
                    <span
                      className={`hidden sm:inline ${
                        isActive
                          ? "text-foreground font-bold"
                          : isDone
                          ? "text-foreground/80"
                          : "text-muted-foreground"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STEP 2 (NON-UNIVERSITY EMAIL): Dedicated Student Verification Page */}
        {/* ========================================================================= */}
        {/* ========================================================================= */}
        {/* STEP 2 (NON-UNIVERSITY EMAIL): Dedicated Student Verification Page */}
        {/* ========================================================================= */}
        {enforcedView === "verify_options" && (
          <div className="space-y-6">
            {/* SECTION 9: PROCESSING UI */}
            {verifyingStage === "PROCESSING" && (
              <div className="p-8 sm:p-12 rounded-2xl bg-card border border-border shadow-md text-center space-y-6">
                <div className="w-16 h-16 rounded-3xl bg-blue-600/10 text-blue-600 flex items-center justify-center mx-auto shadow-sm">
                  <RefreshCw className="w-8 h-8 animate-spin" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <h3 className="text-xl font-bold text-foreground">
                    Verifying Document...
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Your document is being automatically verified. Please keep this window open.
                  </p>
                </div>

                {/* Verification Checkpoints list */}
                <div className="max-w-sm mx-auto p-4 rounded-xl bg-muted/40 border border-border text-left space-y-3">
                  <div className="flex items-center gap-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>✓ Document uploaded securely</span>
                  </div>
                  <div className={`flex items-center gap-3 text-xs font-semibold ${
                    processingStep >= 2 ? "text-emerald-600 dark:text-emerald-400" : "text-blue-600 dark:text-blue-400 animate-pulse"
                  }`}>
                    {processingStep >= 2 ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />}
                    <span>{processingStep >= 2 ? "✓ Reading document & running OCR" : "⏳ Reading document..."}</span>
                  </div>
                  <div className={`flex items-center gap-3 text-xs font-semibold ${
                    processingStep >= 3 ? "text-emerald-600 dark:text-emerald-400" : processingStep >= 2 ? "text-blue-600 dark:text-blue-400 animate-pulse" : "text-muted-foreground"
                  }`}>
                    {processingStep >= 3 ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />}
                    <span>{processingStep >= 3 ? "✓ Matching student & institutional information" : "⏳ Matching student information..."}</span>
                  </div>
                  <div className={`flex items-center gap-3 text-xs font-semibold ${
                    processingStep >= 3 ? "text-blue-600 dark:text-blue-400 animate-pulse" : "text-muted-foreground"
                  }`}>
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>⏳ Checking document details & validity...</span>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 10: AUTOMATIC SUCCESS UI */}
            {verifyingStage === "SUCCESS" && (
              <div className="p-8 sm:p-12 rounded-2xl bg-card border border-border shadow-md text-center space-y-6">
                <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Automatic Verification Passed
                  </div>
                  <h3 className="text-2xl font-black text-foreground">
                    ✓ Verification Complete
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Your document has been automatically verified successfully. Your student status is now verified.
                  </p>
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="gradient"
                    onClick={() => {
                      setVerifyingStage("IDLE");
                      setCurrentView("profile");
                    }}
                    className="h-11 px-8 text-sm font-bold shadow-md shadow-blue-600/20 mx-auto"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {/* DEFAULT VERIFICATION FORM (IDLE) */}
            {verifyingStage === "IDLE" && (
              <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6">
                {/* Persistent Step 2 Status Banners for Pending / Manual Review / Failed / Rejected */}
                {(currentVerificationStatus === "manual_review_requested" ||
                  currentVerificationStatus === "pending" ||
                  currentVerificationStatus === "under_review") && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-0.5 text-xs">
                        <div className="font-bold text-foreground">
                          {currentVerificationStatus === "manual_review_requested"
                            ? "Manual Review Pending Administrative Approval"
                            : "Verification Pending Review"}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          Your verification request is under review. Profile completion (Step 3) will unlock automatically once an authorized reviewer approves your verification.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => refreshUserSession()}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      className="shrink-0"
                    >
                      Refresh Status
                    </Button>
                  </div>
                )}

                {(currentVerificationStatus === "rejected" ||
                  currentVerificationStatus === "verification_failed" ||
                  currentVerificationStatus === "needs_information") && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-foreground">
                        {currentVerificationStatus === "rejected"
                          ? "Verification Rejected — Action Required"
                          : currentVerificationStatus === "needs_information"
                          ? "Additional Documentation Requested"
                          : "Automated Verification Unsuccessful"}
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        {verifRequest?.rejectionReason ||
                          verifRequest?.adminNotes ||
                          failureReason ||
                          "Your previous verification did not pass. Please upload a valid institutional document below to continue."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Heading & Supporting Text */}
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Instant Automated Verification
                  </div>
                  <h3 className="text-xl font-bold text-foreground">
                    Verify Your Student Status
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Upload your semester fee receipt or student ID card. Our automated verification
                    pipeline will verify your credentials instantly.
                  </p>
                </div>

                {/* Automated Verification Highlight */}
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-900 dark:text-blue-200 text-xs flex items-start gap-3">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                  <div className="space-y-0.5">
                    <strong className="font-semibold block">
                      Fast Automated Processing
                    </strong>
                    <span>
                      Upload a clean, high-resolution copy of your receipt or institutional ID.
                      Your document will be automatically scanned and verified in seconds.
                    </span>
                  </div>
                </div>

                {/* Two Selectable Option Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* OPTION 1: Semester Fee Receipt */}
                  <div
                    onClick={() => {
                      setVerificationType("payment_receipt");
                      setUploadedFile(null);
                      setUploadError("");
                    }}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                      verificationType === "payment_receipt"
                        ? "border-blue-600 bg-blue-500/5 shadow-md shadow-blue-500/10"
                        : "border-border hover:border-blue-500/40 bg-card"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                          <Receipt className="w-5 h-5" />
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            verificationType === "payment_receipt"
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {verificationType === "payment_receipt" && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-foreground">Option 1: Semester Fee Receipt</h4>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          Upload a recent university or college semester fee payment receipt.
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-muted/60 text-[11px] text-muted-foreground space-y-1">
                        <p className="font-medium text-foreground">Requirements:</p>
                        <p>• Must be from current or recent semester</p>
                        <p>• Payment date must be within the last 6 months</p>
                        <p>• Must clearly show student name and institutional identifier</p>
                      </div>
                    </div>
                  </div>

                  {/* OPTION 2: Student ID Card */}
                  <div
                    onClick={() => {
                      setVerificationType("student_id_card");
                      setUploadedFile(null);
                      setUploadError("");
                    }}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                      verificationType === "student_id_card"
                        ? "border-blue-600 bg-blue-500/5 shadow-md shadow-blue-500/10"
                        : "border-border hover:border-blue-500/40 bg-card"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                          <IdCard className="w-5 h-5" />
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            verificationType === "student_id_card"
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {verificationType === "student_id_card" && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-foreground">Option 2: Student ID Card</h4>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          Upload a clear image or scan of your valid university student ID card.
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-muted/60 text-[11px] text-muted-foreground space-y-1">
                        <p className="font-medium text-foreground">Requirements:</p>
                        <p>• Clear view of student name, institution & student ID</p>
                        <p>• You will provide a personal recovery email in next step</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upload Dropzone */}
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    {verificationType === "payment_receipt"
                      ? "Upload Semester Fee Payment Receipt"
                      : "Upload College Student ID Card"}
                  </label>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-center space-y-3 ${
                      uploadedFile
                        ? "border-emerald-500/50 bg-emerald-500/5"
                        : "border-border hover:border-blue-500/60 bg-muted/20 hover:bg-muted/30"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
                      onChange={handleVerificationFileSelect}
                      className="hidden"
                    />

                    {uploadedFile ? (
                      <div className="space-y-2">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{uploadedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {uploadedFile.size} • Ready for automated verification
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                        >
                          Change Document
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-foreground">
                            Click to upload or drag and drop your document
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supported formats: PDF, JPG, PNG, WEBP (Max 10 MB)
                          </p>
                        </div>
                        <span className="inline-block px-3 py-1 rounded-lg bg-card border border-border text-xs font-semibold text-muted-foreground">
                          Browse Files
                        </span>
                      </>
                    )}
                  </div>

                  {uploadError && (
                    <div className="p-3 rounded-xl bg-primary/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{uploadError}</span>
                    </div>
                  )}
                </div>

                {/* Navigation Actions */}
                <div className="pt-4 border-t border-border flex items-center justify-end">
                  <Button
                    type="button"
                    variant="gradient"
                    onClick={handleVerificationNext}
                    disabled={!uploadedFile || isUploading}
                    isLoading={isUploading}
                    className="h-11 px-6 text-sm font-semibold shadow-md shadow-blue-600/20"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    {verificationType === "student_id_card"
                      ? "Continue: Personal Email"
                      : "Verify Document Automatically"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2 SUB-STEP: Personal Email Entry for Student ID Card Option */}
        {/* ========================================================================= */}
        {enforcedView === "verify_personal_email" && (
          <form onSubmit={handlePersonalEmailSubmit} className="space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Enter Personal Email Address
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Since you selected Student ID Card verification, please provide your personal email
                  address as an additional contact and recovery channel.
                </p>
              </div>

              {/* Notice regarding separate email storage */}
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-300">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>Separate Email Channel</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Your personal email is stored separately and will not replace your original registration email (
                  <strong className="text-foreground">{student?.email}</strong>). It serves as an additional
                  contact or recovery email.
                </p>
              </div>

              {/* Document Summary Badge */}
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <IdCard className="w-4 h-4 text-blue-600" />
                  <span className="font-semibold text-foreground">
                    Attached ID Card: {uploadedFile?.name}
                  </span>
                </div>
                <span className="text-muted-foreground">{uploadedFile?.size}</span>
              </div>

              <div className="space-y-2">
                <Input
                  label="Personal Email Address"
                  type="email"
                  placeholder="e.g. alex.personal@gmail.com"
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />
                {personalEmailError && (
                  <div className="p-3 rounded-xl bg-primary/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{personalEmailError}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentView("verify_options")}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  Back to ID Upload
                </Button>

                <Button
                  type="submit"
                  variant="gradient"
                  disabled={isUploading}
                  isLoading={isUploading}
                  className="h-11 px-6 text-sm font-semibold shadow-md shadow-blue-600/20"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Verify Document Automatically
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: Complete Profile (Happens AFTER verification) */}
        {/* ========================================================================= */}
        {enforcedView === "profile" && isStudentVerificationApproved(student) && (
          <form onSubmit={handleSaveProfileStep} className="space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6">
              {/* Context Banner */}
              {isUniEmail || currentVerificationStatus === "approved" ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      ✓ Student Status Automatically Verified
                    </p>
                    <p className="text-muted-foreground">
                      Your identity and enrollment have been verified. Complete your academic details, skills, and resume below.
                    </p>
                  </div>
                </div>
              ) : currentVerificationStatus === "manual_review_requested" || currentVerificationStatus === "under_review" || currentVerificationStatus === "pending" ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-amber-800 dark:text-amber-300">
                      Manual Review Requested
                    </p>
                    <p className="text-muted-foreground">
                      Your document has been submitted for review by a CommandSkill verification officer. Please complete your
                      profile details below to finalize your account.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-blue-800 dark:text-blue-300">
                      Complete Your Student Profile
                    </p>
                    <p className="text-muted-foreground">
                      Provide your academic background, core skills, and resume to start exploring internships and opportunities.
                    </p>
                  </div>
                </div>
              )}

              {/* Avatar Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                  Profile Photo
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="relative group">
                    <img
                      src={avatar}
                      alt="Avatar preview"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-500 shadow-xs"
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <Camera className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs text-muted-foreground block">
                      Choose an avatar or keep default:
                    </span>
                    <div className="flex items-center gap-2">
                      {PRESET_AVATARS.map((av, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAvatar(av)}
                          className={`w-8 h-8 rounded-xl overflow-hidden border-2 transition-all ${
                            avatar === av
                              ? "border-blue-600 scale-110 shadow-xs"
                              : "border-transparent opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img src={av} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  placeholder="e.g. Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  leftIcon={<User className="w-4 h-4" />}
                  required
                />
                <Input
                  label="University / Institution"
                  placeholder="e.g. Stanford University"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  leftIcon={<GraduationCap className="w-4 h-4" />}
                  required
                />
              </div>

              {/* Academic Hierarchy */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Stream */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    Academic Stream
                  </label>
                  <select
                    value={academicStream}
                    onChange={(e) => handleStreamChange(e.target.value)}
                    className="w-full h-10 rounded-xl bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:border-blue-500"
                  >
                    {ACADEMIC_HIERARCHY.map((stream) => (
                      <option key={stream.id} value={stream.name}>
                        {stream.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Degree */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    Degree / Program
                  </label>
                  <select
                    value={degree}
                    onChange={(e) => handleDegreeChange(e.target.value)}
                    className="w-full h-10 rounded-xl bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:border-blue-500"
                  >
                    {availablePrograms.map((prog) => (
                      <option key={prog.id} value={prog.name}>
                        {prog.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Specialization */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    Branch / Specialization
                  </label>
                  <select
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full h-10 rounded-xl bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:border-blue-500"
                  >
                    {availableSpecializations.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Year of Study & Graduation Year */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    Current Year
                  </label>
                  <select
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                    className="w-full h-10 rounded-xl bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:border-blue-500"
                  >
                    <option value="1st Year">1st Year (Freshman)</option>
                    <option value="2nd Year">2nd Year (Sophomore)</option>
                    <option value="3rd Year">3rd Year (Junior)</option>
                    <option value="4th Year">4th Year (Senior)</option>
                    <option value="5th Year">5th Year (Dual Degree)</option>
                    <option value="Postgraduate / Masters">Postgraduate / Masters</option>
                    <option value="PhD Candidate">PhD Candidate</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                    Expected Graduation Year
                  </label>
                  <select
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(Number(e.target.value))}
                    className="w-full h-10 rounded-xl bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:border-blue-500"
                  >
                    {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Phone Number"
                  placeholder="+1 (555) 342-8921"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4" />}
                />
              </div>

              {/* Skills Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                  Skills & Technologies <span className="text-blue-500">*</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a skill (e.g. Python, Figma, Docker) & press Enter"
                    value={newSkillInput}
                    onChange={(e) => setNewSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSkill(newSkillInput);
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleAddSkill(newSkillInput)}
                    className="shrink-0"
                  >
                    Add Skill
                  </Button>
                </div>

                {/* Selected Skills */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 text-xs font-medium"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="hover:text-rose-500 ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Suggestions */}
                <div className="pt-2">
                  <span className="text-[11px] text-muted-foreground block mb-1.5">
                    Quick suggestions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_SKILLS.filter((s) => !skills.includes(s))
                      .slice(0, 8)
                      .map((ps) => (
                        <button
                          key={ps}
                          type="button"
                          onClick={() => handleAddSkill(ps)}
                          className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-[11px] text-muted-foreground hover:text-foreground border border-border/80 transition-colors"
                        >
                          + {ps}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* Resume Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                  Resume / CV (Optional)
                </label>
                <div className="p-4 rounded-xl border border-dashed border-border hover:border-blue-500/50 transition-colors bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      {resumeData ? (
                        <>
                          <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            {resumeData.fileName}
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {resumeData.fileSize} • {resumeData.uploadedAt}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-semibold text-foreground">
                            Upload your latest resume
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            PDF or DOCX up to 10 MB
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={resumeInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf"
                      onChange={handleResumeFileSelect}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => resumeInputRef.current?.click()}
                    >
                      <UploadCloud className="w-3.5 h-3.5 mr-1.5" />
                      {resumeData ? "Replace Resume" : "Upload File"}
                    </Button>
                    {resumeData && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setResumeData(null)}
                        className="text-rose-500 hover:text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Social / Portfolio Links */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                  Professional Links (Optional)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    placeholder="https://linkedin.com/in/username"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    leftIcon={<Linkedin className="w-4 h-4" />}
                  />
                  <Input
                    placeholder="https://github.com/username"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    leftIcon={<Github className="w-4 h-4" />}
                  />
                  <Input
                    placeholder="https://yourportfolio.dev"
                    value={portfolio}
                    onChange={(e) => setPortfolio(e.target.value)}
                    leftIcon={<Globe className="w-4 h-4" />}
                  />
                </div>
              </div>

              {/* Short Bio */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase">
                  Brief Bio / Headline
                </label>
                <textarea
                  rows={2}
                  placeholder="Passionate student engineer aspiring to build impactful software products..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl bg-card border border-border p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {!isUniEmail && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentView("verify_options")}
                    className="w-full sm:w-auto justify-center"
                    leftIcon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back to Verification
                  </Button>
                )}
                <div className="sm:ml-auto w-full sm:w-auto">
                  <Button
                    type="submit"
                    variant="gradient"
                    className="w-full sm:w-auto justify-center h-11 px-4 sm:px-6 text-xs sm:text-sm font-semibold shadow-md shadow-blue-600/20"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Save & Complete Onboarding
                  </Button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: Completion Overview & Administrative Verification Status */}
        {/* ========================================================================= */}
        {enforcedView === "overview" &&
          isStudentVerificationApproved(student) &&
          isProfileStepCompleted(student) && (
          <div className="space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-xs space-y-6">
              {/* Status Header */}
              <div className="text-center space-y-3 py-2">
                {currentVerificationStatus === "approved" && (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verification Status: Approved & Verified
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        {isUniEmail
                          ? "University Email Verified & Profile Complete!"
                          : "Document Approved & Verified!"}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
                        Your student profile has been verified. You have full verified candidate status
                        on CommandSkill.
                      </p>
                    </div>
                  </>
                )}

                {(currentVerificationStatus === "manual_review_requested" ||
                  currentVerificationStatus === "under_review" ||
                  currentVerificationStatus === "pending") && (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-sm">
                      <Clock className="w-7 h-7 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        Verification Status: Manual Review Requested
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        Document Under Manual Administrative Review
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
                        Your document has been submitted for manual review by a CommandSkill verification officer.
                        You will be notified as soon as the review is complete. You can now access your workspace.
                      </p>
                    </div>
                  </>
                )}

                {currentVerificationStatus === "verification_failed" && (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-sm">
                      <AlertTriangle className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Verification Status: Automated Verification Unsuccessful
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        Verification Action Required
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
                        {failureReason || "We couldn't verify your document automatically. You can upload again or request manual review."}
                      </p>
                    </div>
                  </>
                )}

                {currentVerificationStatus === "needs_information" && (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-sm">
                      <AlertTriangle className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-xs font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Verification Status: Additional Information Required
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        Admin Requested Additional Documentation
                      </h3>
                      <p className="text-xs sm:text-sm text-foreground max-w-lg mx-auto font-medium">
                        {verifRequest?.adminNotes || "Please upload a clearer fee receipt or ID document to complete your verification."}
                      </p>
                    </div>
                  </>
                )}

                {currentVerificationStatus === "rejected" && (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm">
                      <ShieldAlert className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Verification Status: Rejected
                      </div>
                      <h3 className="text-xl font-bold text-foreground">
                        Document Verification Rejected
                      </h3>
                      <p className="text-xs sm:text-sm text-rose-600 dark:text-rose-400 max-w-lg mx-auto font-medium">
                        Reason: {verifRequest?.rejectionReason || "Uploaded document was unreadable or expired."}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Submission Summary Table */}
              <div className="p-5 rounded-2xl bg-muted/40 border border-border space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Student Account & Verification Summary
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Student Name</span>
                    <p className="font-semibold text-foreground">{student?.name || name || "Alex Rivera"}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">University / Institution</span>
                    <p className="font-semibold text-foreground">{student?.university || university || "Stanford University"}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Institutional Student ID</span>
                    <p className="font-semibold text-foreground font-mono">
                      {student?.studentId || student?.institutionalId || student?.enrollmentNumber || "CSE2024012"}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Degree & Program</span>
                    <p className="font-semibold text-foreground">
                      {student?.degree || degree || "B.Tech"} - {student?.specialization || specialization || "Computer Science"}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Primary Email</span>
                    <p className="font-semibold text-foreground">{student?.email}</p>
                  </div>

                  {student?.personalEmail && (
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-muted-foreground text-[11px]">Personal Recovery Email</span>
                      <p className="font-semibold text-foreground">{student.personalEmail}</p>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Verification Method</span>
                    <p className="font-semibold text-foreground">
                      {isUniEmail
                        ? "Institutional Email Domain"
                        : currentVerificationStatus === "approved"
                        ? "Automated Document Verification"
                        : verifRequest?.verificationType === "payment_receipt" || verificationType === "payment_receipt"
                        ? "Semester Fee Receipt"
                        : "College Student ID Card"}
                    </p>
                  </div>

                  {!isUniEmail && (
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-muted-foreground text-[11px]">Uploaded Document</span>
                      <p className="font-semibold text-foreground truncate">
                        {lastUploadedDoc?.name || verifRequest?.documentName || uploadedFile?.name || "Submitted Document"}
                      </p>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                    <span className="text-muted-foreground text-[11px]">Submitted At</span>
                    <p className="font-semibold text-foreground">
                      {verifRequest?.submittedAt || "Just now"}
                    </p>
                  </div>

                  {verifRequest?.reviewedAt && (
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-muted-foreground text-[11px]">Reviewed At</span>
                      <p className="font-semibold text-foreground">{verifRequest.reviewedAt}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                {currentVerificationStatus === "rejected" || currentVerificationStatus === "needs_information" ? (
                  <Button
                    type="button"
                    variant="gradient"
                    onClick={handleResubmit}
                    className="w-full sm:w-auto h-11 px-6 text-sm font-semibold shadow-md shadow-blue-600/20"
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                  >
                    {currentVerificationStatus === "needs_information"
                      ? "Upload Requested Document"
                      : "Resubmit Valid Document"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="gradient"
                    onClick={() => router.push("/dashboard")}
                    className="w-full sm:w-auto h-11 px-6 text-sm font-semibold shadow-md shadow-blue-600/20"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Proceed to Student Workspace
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentView("profile")}
                  className="w-full sm:w-auto"
                >
                  Edit Profile Details
                </Button>
              </div>

              {/* Admin Manual Review Simulator (For Testing & Evaluation) */}
              <div className="pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAdminReviewTools(!showAdminReviewTools)}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>
                    {showAdminReviewTools ? "Hide" : "Show"} Administrative Manual Review Simulator
                    (For Testing)
                  </span>
                </button>

                {showAdminReviewTools && (
                  <div className="mt-3 p-4 rounded-xl bg-muted/50 border border-border space-y-3">
                    <p className="text-xs font-semibold text-foreground">
                      Admin Manual Verification Simulator:
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Simulate how the CommandSkill administration team reviews and resolves this manual
                      verification request.
                    </p>

                    <div className="space-y-2">
                      <Input
                        placeholder="Rejection reason (if rejecting)... e.g. Payment receipt is older than 6 months"
                        value={rejectionReasonInput}
                        onChange={(e) => setRejectionReasonInput(e.target.value)}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="gradient"
                        onClick={() => {
                          reviewVerification("approved");
                          success("Simulated Admin Review: Document Approved!");
                        }}
                        className="text-xs"
                      >
                        Simulate Admin Approval
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          reviewVerification(
                            "rejected",
                            rejectionReasonInput.trim() ||
                              "Uploaded document is blurred, expired, or invalid."
                          );
                          toastError("Simulated Admin Review: Document Rejected.");
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                      >
                        Simulate Admin Rejection
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          submitStudentVerification({
                            verificationType:
                              verifRequest?.verificationType || "payment_receipt",
                            documentName:
                              verifRequest?.documentName || "Verification_Document.pdf",
                            documentSize: verifRequest?.documentSize || "1.2 MB",
                            documentUrl: verifRequest?.documentUrl || "#",
                            personalEmail: student?.personalEmail,
                          });
                          info("Reset status to Pending Manual Review.");
                        }}
                        className="text-xs text-muted-foreground"
                      >
                        Reset to Pending
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-muted-foreground border-t border-border mt-auto">
        &copy; {new Date().getFullYear()} CommandSkill Platform • Secure Student Verification
      </footer>

      {/* SECTION 11: Failure Modal with [Upload Again] and [Request Manual Review] */}
      <StudentVerificationFailureModal
        isOpen={isFailureModalOpen}
        onClose={() => setIsFailureModalOpen(false)}
        documentName={lastUploadedDoc?.name || uploadedFile?.name}
        failureReason={failureReason}
        onUploadAgain={handleUploadAgain}
        onRequestManualReview={handleOpenManualReviewConfirm}
      />

      {/* SECTION 13: Manual Review Second Confirmation Modal */}
      <ManualReviewConfirmationModal
        isOpen={isConfirmManualModalOpen}
        onClose={() => setIsConfirmManualModalOpen(false)}
        documentName={lastUploadedDoc?.name || uploadedFile?.name}
        onConfirm={handleConfirmManualReview}
      />

      {/* SECTION 15: Manual Review Success Modal */}
      <ManualReviewSuccessModal
        isOpen={isSuccessManualModalOpen}
        onClose={handleManualReviewSuccessClose}
        documentName={lastUploadedDoc?.name || uploadedFile?.name}
      />
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <p className="text-xs text-muted-foreground font-medium">Loading workspace onboarding...</p>
          </div>
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}

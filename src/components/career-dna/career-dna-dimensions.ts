import { careerGoalProgress } from "@/lib/career-goals";
import { isDemoAccount } from "@/lib/demo-accounts";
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

export type CareerDNADimensionId =
  | "skills"
  | "projects"
  | "experience"
  | "strengths"
  | "education"
  | "achievements"
  | "goals";

export type DimensionVerificationLevel =
  | "verified"
  | "mixed"
  | "self-reported"
  | "unverified";

export interface DimensionStatusLine {
  text: string;
  tone: "verified" | "muted" | "info";
}

export interface CareerDNADimensionCardData {
  id: CareerDNADimensionId;
  title: string;
  score: number | null;
  scoreLabel: string;
  verificationLevel: DimensionVerificationLevel;
  verificationBadgeLabel: string;
  statusLines: [DimensionStatusLine, DimensionStatusLine];
  summary: string;
}

export interface CareerDNANextStep {
  id: string;
  dimensionId: CareerDNADimensionId;
  title: string;
  subtitle: string;
  actionType: "open-dimension" | "update-resume" | "recalculate" | "navigate";
  href?: string;
}

export interface CareerDNADimensionsInput {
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
}

export function getCareerDNAScoreRating(score: number | null | undefined): {
  label: string;
  variant: "emerald" | "blue" | "amber" | "secondary";
} {
  if (score === null || score === undefined || Number.isNaN(score)) {
    return { label: "Not Analyzed", variant: "secondary" };
  }
  if (score >= 85) {
    return { label: "Career Ready", variant: "emerald" };
  }
  if (score >= 75) {
    return { label: "Strong Candidate", variant: "emerald" };
  }
  if (score >= 60) {
    return { label: "Good Progress", variant: "blue" };
  }
  return { label: "Developing", variant: "amber" };
}

function isDocVerified(doc: DocumentRecord): boolean {
  const verifiedStatus =
    doc.verificationStatus === "VERIFIED" ||
    doc.verificationStatus === "AUTO_VERIFIED";
  if (!verifiedStatus) return false;
  if (doc.expiryStatus === "EXPIRED") return false;
  if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= Date.now()) {
    return false;
  }
  return true;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getBadgeLabel(level: DimensionVerificationLevel): string {
  switch (level) {
    case "verified":
      return "Verified Evidence";
    case "mixed":
      return "Verified & Self-Reported";
    case "self-reported":
      return "Self-Reported";
    default:
      return "Pending Evidence";
  }
}

export function buildCareerDNADimensions(
  input: CareerDNADimensionsInput
): CareerDNADimensionCardData[] {
  const {
    user,
    careerDNA,
    githubConnection,
    codeforcesConnection,
    leetcodeConnection,
    huggingfaceConnection,
    activeResume,
    certificates = [],
    certificateDNA,
    documents = [],
  } = input;

  const student =
    user && (user.role || "").toLowerCase() === "student"
      ? (user as StudentProfile)
      : (user as StudentProfile | undefined);

  const verifiedDocs = documents.filter(isDocVerified);
  const breakdown = careerDNA?.sourceBreakdown;
  const dims = careerDNA?.scoringVersion === "evidence-v1" && !careerDNA.githubStats ? undefined : careerDNA?.dimensions as Partial<CareerDNAScoreDimensions> | undefined;

  // 1. SKILLS
  const dnaTopSkills = Array.isArray(careerDNA?.topSkills) ? careerDNA.topSkills : [];
  const profileSkills = Array.isArray(student?.skills) ? student.skills : [];
  const resumeSkills = Array.isArray(activeResume?.resumeDNA?.skills)
    ? activeResume.resumeDNA.skills
    : [];
  const certVerifiedSkills = Array.isArray(certificateDNA?.topVerifiedSkills)
    ? certificateDNA.topVerifiedSkills
    : [];

  const verifiedSkillNames = new Set<string>();
  for (const sk of dnaTopSkills) {
    if (sk?.name) verifiedSkillNames.add(sk.name.trim().toLowerCase());
  }
  for (const sk of certVerifiedSkills) {
    if (sk?.name) verifiedSkillNames.add(sk.name.trim().toLowerCase());
  }
  const verifiedSkillsCount =
    careerDNA?.verifiedSkillsCount ?? verifiedSkillNames.size;

  const selfReportedSkillNames = new Set<string>();
  for (const sk of profileSkills) {
    const normalized = sk.trim().toLowerCase();
    if (normalized && !verifiedSkillNames.has(normalized)) {
      selfReportedSkillNames.add(normalized);
    }
  }
  for (const sk of resumeSkills) {
    const normalized = sk?.name?.trim().toLowerCase();
    if (normalized && !verifiedSkillNames.has(normalized)) {
      selfReportedSkillNames.add(normalized);
    }
  }
  const selfReportedSkillsCount = selfReportedSkillNames.size;

  const skillsScoreRaw =
    careerDNA?.scoringVersion === "evidence-v1" ? breakdown?.skillsScore ?? null : breakdown?.skillsScore ??
    (dims?.technicalDepth !== undefined && dims?.technicalBreadth !== undefined
      ? (dims.technicalDepth + dims.technicalBreadth) / 2
      : null);
  const skillsScore = skillsScoreRaw !== null ? clampScore(skillsScoreRaw) : null;

  const skillsVerification: DimensionVerificationLevel =
    verifiedSkillsCount > 0 && selfReportedSkillsCount > 0
      ? "mixed"
      : verifiedSkillsCount > 0
      ? "verified"
      : selfReportedSkillsCount > 0
      ? "self-reported"
      : "unverified";

  const skillsCard: CareerDNADimensionCardData = {
    id: "skills",
    title: "Skills",
    score: skillsScore,
    scoreLabel: skillsScore !== null ? `${skillsScore}%` : "Not analyzed",
    verificationLevel: skillsVerification,
    verificationBadgeLabel: getBadgeLabel(skillsVerification),
    statusLines: [
      verifiedSkillsCount > 0
        ? {
            text: `${verifiedSkillsCount} skill${verifiedSkillsCount === 1 ? "" : "s"} verified`,
            tone: "verified",
          }
        : selfReportedSkillsCount > 0
        ? {
            text: `${selfReportedSkillsCount} skill${selfReportedSkillsCount === 1 ? "" : "s"} listed`,
            tone: "info",
          }
        : { text: "No skills added yet", tone: "muted" },
      selfReportedSkillsCount > 0 && verifiedSkillsCount > 0
        ? { text: `${selfReportedSkillsCount} self-reported`, tone: "muted" }
        : activeResume?.resumeDNA?.skills?.length
        ? { text: `${activeResume.resumeDNA.skills.length} extracted from resume`, tone: "info" }
        : githubConnection?.syncStatus === "SYNCED"
        ? { text: "Backed by GitHub repositories", tone: "verified" }
        : { text: "Connect GitHub to verify", tone: "muted" },
    ],
    summary:
      careerDNA?.scoringVersion === "evidence-v1"
        ? "Scores use matched assessments or the share of supporting sources across projects, repositories, resumes and credentials."
        : "Technical capabilities validated across source code analysis, resume parsing, and verified credentials.",
  };

  // 2. PROJECTS
  const featuredProjects = Array.isArray(careerDNA?.featuredProjects)
    ? careerDNA.featuredProjects
    : [];
  const profileProjects = Array.isArray(student?.projects) ? student.projects : [];
  const resumeProjects = Array.isArray(activeResume?.resumeDNA?.projects)
    ? activeResume.resumeDNA.projects
    : [];

  const verifiedProjectTitles = new Set(
    featuredProjects
      .filter(p => careerDNA?.scoringVersion !== "evidence-v1" || p.id.startsWith("project_gh_"))
      .map((p) => p?.title?.trim().toLowerCase())
      .filter((t): t is string => Boolean(t))
  );
  const allProjectTitles = new Set<string>(verifiedProjectTitles);
  for (const p of profileProjects) {
    if (p?.title) allProjectTitles.add(p.title.trim().toLowerCase());
  }
  for (const p of resumeProjects) {
    if (p?.title) allProjectTitles.add(p.title.trim().toLowerCase());
  }

  const totalProjectsCount = allProjectTitles.size;
  const verifiedProjectsCount = verifiedProjectTitles.size;
  const projectsScoreRaw =
    careerDNA?.scoringVersion === "evidence-v1" ? breakdown?.projectsScore ?? null : breakdown?.projectsScore ??
    (dims?.projectComplexity !== undefined ? dims.projectComplexity : null);
  const projectsScore = projectsScoreRaw !== null ? clampScore(projectsScoreRaw) : null;

  const projectsVerification: DimensionVerificationLevel =
    verifiedProjectsCount > 0 && totalProjectsCount > verifiedProjectsCount
      ? "mixed"
      : verifiedProjectsCount > 0
      ? "verified"
      : totalProjectsCount > 0
      ? "self-reported"
      : "unverified";

  const projectsCard: CareerDNADimensionCardData = {
    id: "projects",
    title: "Projects",
    score: projectsScore,
    scoreLabel: projectsScore !== null ? `${projectsScore}%` : "Not analyzed",
    verificationLevel: projectsVerification,
    verificationBadgeLabel: getBadgeLabel(projectsVerification),
    statusLines: [
      totalProjectsCount > 0
        ? {
            text: `${totalProjectsCount} project${totalProjectsCount === 1 ? "" : "s"} added`,
            tone: verifiedProjectsCount > 0 ? "verified" : "info",
          }
        : { text: "No projects added yet", tone: "muted" },
      verifiedProjectsCount > 0
        ? { text: `${verifiedProjectsCount} verified`, tone: "verified" }
        : githubConnection?.syncStatus === "SYNCING"
        ? { text: "GitHub sync in progress", tone: "info" }
        : { text: "0 verified via GitHub", tone: "muted" },
    ],
    summary:
      "Project architecture, repository activity, and technical depth synthesized from GitHub and profile builds.",
  };

  // 3. EXPERIENCE
  const resumeExperiences = Array.isArray(activeResume?.resumeDNA?.experience)
    ? activeResume.resumeDNA.experience
    : [];
  const profileExperiences = Array.isArray((student as any)?.experiences)
    ? ((student as any).experiences as Array<Record<string, unknown>>)
    : [];
  const verifiedInternshipDocs = verifiedDocs.filter(
    (d) => d.documentType === "INTERNSHIP_CERTIFICATE"
  );

  const uniqueExpKeys = new Set<string>();
  for (const exp of resumeExperiences) {
    const key = `${exp.organization || ""}::${exp.role || ""}`.trim().toLowerCase();
    if (key && key !== "::") uniqueExpKeys.add(key);
  }
  for (const exp of profileExperiences) {
    const key = `${String(exp.company || exp.organization || "")}::${String(
      exp.role || exp.title || ""
    )}`
      .trim()
      .toLowerCase();
    if (key && key !== "::") uniqueExpKeys.add(key);
  }

  const totalExperienceCount = Math.max(uniqueExpKeys.size, verifiedInternshipDocs.length);
  const verifiedExperienceCount = verifiedInternshipDocs.length;
  const experienceScoreRaw = breakdown?.experienceScore ?? null;
  const experienceScore = experienceScoreRaw !== null ? clampScore(experienceScoreRaw) : null;

  const experienceVerification: DimensionVerificationLevel =
    verifiedExperienceCount > 0 && totalExperienceCount > verifiedExperienceCount
      ? "mixed"
      : verifiedExperienceCount > 0
      ? "verified"
      : totalExperienceCount > 0
      ? "self-reported"
      : "unverified";

  const experienceCard: CareerDNADimensionCardData = {
    id: "experience",
    title: "Experience",
    score: experienceScore,
    scoreLabel: experienceScore !== null ? `${experienceScore}%` : "Not analyzed",
    verificationLevel: experienceVerification,
    verificationBadgeLabel: getBadgeLabel(experienceVerification),
    statusLines: [
      totalExperienceCount > 0
        ? {
            text: `${totalExperienceCount} experience${totalExperienceCount === 1 ? "" : "s"} added`,
            tone: verifiedExperienceCount > 0 ? "verified" : "info",
          }
        : { text: "No experience entries yet", tone: "muted" },
      verifiedExperienceCount > 0
        ? { text: `${verifiedExperienceCount} verified`, tone: "verified" }
        : totalExperienceCount > 0
        ? { text: "Self-reported on resume", tone: "muted" }
        : { text: "Add internships or upload proof", tone: "muted" },
    ],
    summary:
      "Internships, industry roles, and practical delivery verified against uploaded internship credentials.",
  };

  // 4. STRENGTHS
  const dimensionEntries: Array<{ key: keyof CareerDNAScoreDimensions; score: number }> = dims
    ? (
        Object.entries(dims) as Array<[keyof CareerDNAScoreDimensions, number | undefined]>
      )
        .filter((entry): entry is [keyof CareerDNAScoreDimensions, number] =>
          typeof entry[1] === "number"
        )
        .map(([key, score]) => ({ key, score }))
    : [];

  const strongDimensionsCount = dimensionEntries.filter((d) => d.score >= 70).length;
  const resumeStrengthsCount = Array.isArray(activeResume?.resumeDNA?.strengths)
    ? activeResume.resumeDNA.strengths.length
    : 0;
  const keyStrengthsCount =
    strongDimensionsCount > 0 ? strongDimensionsCount : resumeStrengthsCount;

  const strengthsScoreRaw =
    dimensionEntries.length > 0
      ? dimensionEntries.reduce((acc, item) => acc + item.score, 0) /
        dimensionEntries.length
      : careerDNA?.scoringVersion === "evidence-v1" ? null : careerDNA?.overallScore ?? null;
  const strengthsScore = strengthsScoreRaw !== null ? clampScore(strengthsScoreRaw) : null;

  const strengthsVerification: DimensionVerificationLevel =
    strongDimensionsCount > 0
      ? "verified"
      : resumeStrengthsCount > 0
      ? "self-reported"
      : "unverified";

  const strengthsCard: CareerDNADimensionCardData = {
    id: "strengths",
    title: "Strengths",
    score: strengthsScore,
    scoreLabel: strengthsScore !== null ? `${strengthsScore}%` : "Not analyzed",
    verificationLevel: strengthsVerification,
    verificationBadgeLabel: getBadgeLabel(strengthsVerification),
    statusLines: [
      keyStrengthsCount > 0
        ? {
            text: `${keyStrengthsCount} key strength${keyStrengthsCount === 1 ? "" : "s"}`,
            tone: strongDimensionsCount > 0 ? "verified" : "info",
          }
        : { text: "Strength analysis pending", tone: "muted" },
      careerDNA?.overallScore !== undefined && careerDNA?.overallScore !== null
        ? { text: "Based on verified evidence", tone: "info" }
        : activeResume?.resumeDNA
        ? { text: "Based on active resume", tone: "info" }
        : { text: "Recalculate to evaluate", tone: "muted" },
    ],
    summary:
      "Core engineering traits across technical depth, architecture quality, problem solving, and consistency.",
  };

  // 5. EDUCATION
  const verifiedAcademicDocs = verifiedDocs.filter(
    (d) => d.documentType === "DEGREE_CERTIFICATE" || d.documentType === "MARKSHEET"
  );
  const studentAccountVerified = isStudentVerified(student);
  const hasAcademicDocVerified = verifiedAcademicDocs.length > 0;
  const hasEducationInfo = Boolean(student?.degree || student?.university);
  const degreeSummary = student?.degree
    ? `${student.degree}${student.branch ? ` (${student.branch})` : ""}`
    : student?.university || "Add education details";

  const educationScoreRaw = breakdown?.educationScore ?? null;
  const educationScore = educationScoreRaw !== null ? clampScore(educationScoreRaw) : null;

  const educationVerification: DimensionVerificationLevel =
    hasAcademicDocVerified || (studentAccountVerified && hasEducationInfo)
      ? "verified"
      : hasEducationInfo
      ? "self-reported"
      : "unverified";

  const educationCard: CareerDNADimensionCardData = {
    id: "education",
    title: "Education",
    score: educationScore,
    scoreLabel: educationScore !== null ? `${educationScore}%` : "Not analyzed",
    verificationLevel: educationVerification,
    verificationBadgeLabel: getBadgeLabel(educationVerification),
    statusLines: [
      {
        text: degreeSummary,
        tone: hasEducationInfo ? "verified" : "muted",
      },
      hasAcademicDocVerified || studentAccountVerified
        ? { text: "Academic details verified", tone: "verified" }
        : hasEducationInfo
        ? { text: "Self-reported academic profile", tone: "muted" }
        : { text: "Complete profile education", tone: "muted" },
    ],
    summary:
      "Academic standing, university verification, degree credentials, and coursework alignment.",
  };

  // 6. ACHIEVEMENTS
  const profileCerts = Array.isArray(student?.certifications)
    ? student.certifications
    : [];
  const resumeAchievements = Array.isArray(activeResume?.resumeDNA?.achievements)
    ? activeResume.resumeDNA.achievements
    : [];

  const certTitles = new Set<string>();
  for (const c of certificates) {
    if (c.certificateTitle) certTitles.add(c.certificateTitle.trim().toLowerCase());
  }
  for (const c of profileCerts) {
    if (c.name) certTitles.add(c.name.trim().toLowerCase());
  }

  const verifiedCertCount =
    certificateDNA?.verifiedCount ??
    certificates.filter((c) => c.verificationStatus === "VERIFIED").length;

  const verifiedPlatformsCount =
    (careerDNA?.codeforcesStats || codeforcesConnection?.status === "VERIFIED" ? 1 : 0) +
    (careerDNA?.leetcodeStats || leetcodeConnection?.status === "VERIFIED" ? 1 : 0) +
    (careerDNA?.huggingfaceStats || huggingfaceConnection?.syncStatus === "SYNCED" ? 1 : 0);

  const totalAchievementsCount =
    certTitles.size + resumeAchievements.length + verifiedPlatformsCount;
  const verifiedAchievementsCount = verifiedCertCount + verifiedPlatformsCount;

  const achievementsScoreRaw =
    certificateDNA?.score ??
    breakdown?.certificatesScore ??
    breakdown?.codeforcesScore ??
    breakdown?.leetcodeScore ??
    null;
  const achievementsScore =
    achievementsScoreRaw !== null ? clampScore(achievementsScoreRaw) : null;

  const achievementsVerification: DimensionVerificationLevel =
    verifiedAchievementsCount > 0 &&
    totalAchievementsCount > verifiedAchievementsCount
      ? "mixed"
      : verifiedAchievementsCount > 0
      ? "verified"
      : totalAchievementsCount > 0
      ? "self-reported"
      : "unverified";

  const achievementsCard: CareerDNADimensionCardData = {
    id: "achievements",
    title: "Achievements",
    score: achievementsScore,
    scoreLabel: achievementsScore !== null ? `${achievementsScore}%` : "Not analyzed",
    verificationLevel: achievementsVerification,
    verificationBadgeLabel: getBadgeLabel(achievementsVerification),
    statusLines: [
      totalAchievementsCount > 0
        ? {
            text: `${totalAchievementsCount} achievement${
              totalAchievementsCount === 1 ? "" : "s"
            }`,
            tone: verifiedAchievementsCount > 0 ? "verified" : "info",
          }
        : { text: "No achievements added", tone: "muted" },
      verifiedAchievementsCount > 0
        ? { text: `${verifiedAchievementsCount} verified`, tone: "verified" }
        : { text: "Upload certificates to verify", tone: "muted" },
    ],
    summary:
      "Accredited certificates, competitive programming milestones, and verified platform distinctions.",
  };

  const goalsCard = student && isDemoAccount(student.id)
    ? demoGoalsCard(student, careerDNA)
    : savedGoalsCard(student?.careerGoals);

  return [
    skillsCard,
    projectsCard,
    experienceCard,
    strengthsCard,
    educationCard,
    achievementsCard,
    goalsCard,
  ];
}

export function buildCareerDNANextSteps(
  input: CareerDNADimensionsInput,
  dimensions: CareerDNADimensionCardData[]
): CareerDNANextStep[] {
  const { careerDNA, githubConnection, activeResume, certificates = [] } = input;
  const steps: CareerDNANextStep[] = [];

  if (!githubConnection || githubConnection.syncStatus !== "SYNCED") {
    steps.push({
      id: "step_connect_github",
      dimensionId: "projects",
      title: "Connect & sync GitHub",
      subtitle: "Verify real repository architecture & skills",
      actionType: "navigate",
      href: "/dashboard/connected-accounts",
    });
  }

  if (!activeResume) {
    steps.push({
      id: "step_upload_resume",
      dimensionId: "experience",
      title: "Upload your active resume",
      subtitle: "Extract experience and skills into Career DNA",
      actionType: "update-resume",
    });
  }

  if (certificates.length === 0) {
    steps.push({
      id: "step_add_certificate",
      dimensionId: "achievements",
      title: "Add verified certificates",
      subtitle: "Strengthen your Achievements dimension",
      actionType: "open-dimension",
    });
  }

  const goalsDim = dimensions.find((d) => d.id === "goals");
  if (goalsDim && (goalsDim.score === null || goalsDim.score < 85)) {
    steps.push({
      id: "step_refine_goals",
      dimensionId: "goals",
      title: "Refine your career goals",
      subtitle: "Align target roles with matching drives",
      actionType: "open-dimension",
    });
  }

  if (Array.isArray(careerDNA?.nextBestActions)) {
    for (const action of careerDNA.nextBestActions) {
      if (steps.length >= 3) break;
      const titleLower = `${action.title} ${action.source}`.toLowerCase();
      let dimId: CareerDNADimensionId = "strengths";
      if (titleLower.includes("test") || titleLower.includes("skill")) dimId = "skills";
      else if (titleLower.includes("project") || titleLower.includes("ci/cd") || titleLower.includes("github"))
        dimId = "projects";
      else if (titleLower.includes("resume") || titleLower.includes("experience"))
        dimId = "experience";

      if (!steps.some((s) => s.title === action.title)) {
        steps.push({
          id: action.id || `step_${steps.length}`,
          dimensionId: dimId,
          title: action.title,
          subtitle: action.reason,
          actionType: "open-dimension",
        });
      }
    }
  }

  // Ensure up to 3 useful real-action cards if profile is already strong
  const fallbacks: CareerDNANextStep[] = [
    {
      id: "step_skills_review",
      dimensionId: "skills",
      title: "Review verified skills",
      subtitle: "Inspect evidence confidence across technologies",
      actionType: "open-dimension",
    },
    {
      id: "step_projects_review",
      dimensionId: "projects",
      title: "Highlight key projects",
      subtitle: "Verify repositories to boost credibility",
      actionType: "open-dimension",
    },
    {
      id: "step_recalculate",
      dimensionId: "strengths",
      title: "Refresh Career DNA analysis",
      subtitle: "Re-evaluate latest resume and account updates",
      actionType: "recalculate",
    },
  ];

  for (const fb of fallbacks) {
    if (steps.length >= 3) break;
    if (!steps.some((s) => s.dimensionId === fb.dimensionId)) {
      steps.push(fb);
    }
  }

  return steps.slice(0, 3);
}



function savedGoalsCard(goals: StudentProfile["careerGoals"]): CareerDNADimensionCardData {
  const { completed, total, score } = careerGoalProgress(goals);
  const level = completed ? "self-reported" : "unverified";
  return {
    id: "goals",
    title: "Career Goals",
    score,
    scoreLabel: `${score}%`,
    verificationLevel: level,
    verificationBadgeLabel: completed ? getBadgeLabel(level) : "Not set",
    statusLines: [
      { text: goals?.targetRole?.trim() || "Set a target role", tone: goals?.targetRole ? "info" : "muted" },
      { text: `${completed} of ${total} goal fields saved`, tone: "info" },
    ],
    summary: "This percentage shows how much of your career plan you have saved. Each field counts equally.",
  };
}

function demoGoalsCard(student: StudentProfile, careerDNA: CareerDNADimensionsInput["careerDNA"]): CareerDNADimensionCardData {
  const directions = Array.isArray(careerDNA?.potentialCareerDirections)
    ? careerDNA.potentialCareerDirections
    : [];
  const hasHeadlineOrSpec = Boolean(
    student?.specialization?.trim() || student?.headline?.trim()
  );
  const hasAvailabilityStatus = Boolean(student?.status?.trim());
  const primaryGoalLabel =
    directions[0] ||
    student?.specialization?.trim() ||
    student?.headline?.trim() ||
    "Set target career role";

  const goalCompletenessParts = [
    hasHeadlineOrSpec,
    hasAvailabilityStatus,
    Boolean(student?.bio?.trim()),
    directions.length > 0,
  ].filter(Boolean).length;

  const goalsScore =
    goalCompletenessParts > 0
      ? clampScore(40 + goalCompletenessParts * 15)
      : null;

  const goalsVerification: DimensionVerificationLevel =
    directions.length > 0 && hasHeadlineOrSpec
      ? "mixed"
      : hasHeadlineOrSpec || hasAvailabilityStatus
      ? "self-reported"
      : "unverified";

  return {
    id: "goals",
    title: "Career Goals",
    score: goalsScore,
    scoreLabel: goalsScore !== null ? `${goalsScore}%` : "Not set",
    verificationLevel: goalsVerification,
    verificationBadgeLabel: getBadgeLabel(goalsVerification),
    statusLines: [
      {
        text: primaryGoalLabel,
        tone: hasHeadlineOrSpec || directions.length > 0 ? "verified" : "muted",
      },
      hasHeadlineOrSpec && hasAvailabilityStatus
        ? { text: "Target role & availability set", tone: "info" }
        : { text: "Set short-term career direction", tone: "muted" },
    ],
    summary:
      "Your stated career trajectory, role preferences, and alignment with verified technical capabilities.",
  };
}

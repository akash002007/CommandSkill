import type { Certification, Project, RecruiterStudentCandidate, StudentProfile } from "@/types";

export interface ProfileStrengthInput {
  name?: string | null;
  avatar?: string | null;
  headline?: string | null;
  location?: string | null;
  bio?: string | null;
  university?: string | null;
  degree?: string | null;
  branch?: string | null;
  specialization?: string | null;
  cgpa?: string | number | null;
  graduationYear?: number | string | null;
  skills?: Array<string | null | undefined> | null;
  resume?:
    | {
        fileName?: string | null;
        url?: string | null;
      }
    | string
    | null;
  resumeUrl?: string | null;
  projects?: Array<Partial<Project> | null | undefined> | null;
  certifications?: Array<Partial<Certification> | null | undefined> | null;
  socialLinks?: {
    github?: string | null;
    linkedin?: string | null;
    leetcode?: string | null;
    codeforces?: string | null;
    portfolio?: string | null;
    twitter?: string | null;
    behance?: string | null;
    researchgate?: string | null;
    ssrn?: string | null;
  } | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  behanceUrl?: string | null;
  researchGateUrl?: string | null;
  ssrnUrl?: string | null;
}

export type ProfileChecklistTab =
  | "profile"
  | "overview"
  | "projects"
  | "resume"
  | "certifications";

export interface ProfileStrengthCriterion {
  id: string;
  label: string;
  weight: number;
  earned: number;
  completed: boolean;
  hint: string;
  tabTarget: ProfileChecklistTab;
}

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function hasValidCgpa(cgpa: unknown): boolean {
  if (typeof cgpa === "number") {
    return Number.isFinite(cgpa) && cgpa > 0;
  }
  return hasText(cgpa);
}

function hasValidGraduationYear(gradYear: unknown): boolean {
  if (typeof gradYear === "number") {
    return Number.isFinite(gradYear) && gradYear > 0;
  }
  if (typeof gradYear === "string") {
    const parsed = Number(gradYear.trim());
    return Number.isFinite(parsed) && parsed > 0;
  }
  return false;
}

function hasResumeAttached(profile: ProfileStrengthInput): boolean {
  if (hasText(profile.resumeUrl)) {
    return true;
  }
  if (typeof profile.resume === "string") {
    return hasText(profile.resume);
  }
  if (profile.resume && typeof profile.resume === "object") {
    return hasText(profile.resume.fileName) || hasText(profile.resume.url);
  }
  return false;
}

function countUniqueSkills(skills: ProfileStrengthInput["skills"]): number {
  if (!Array.isArray(skills)) return 0;
  const unique = new Set<string>();
  for (const skill of skills) {
    if (hasText(skill)) {
      unique.add((skill as string).trim().toLowerCase());
    }
  }
  return unique.size;
}

function countValidItems(items: Array<unknown> | null | undefined): number {
  if (!Array.isArray(items)) return 0;
  let count = 0;
  for (const item of items) {
    if (item && typeof item === "object") {
      count += 1;
    } else if (typeof item === "string" && item.trim().length > 0) {
      count += 1;
    }
  }
  return count;
}

function countExternalLinks(profile: ProfileStrengthInput): number {
  const candidates: Array<unknown> = [
    profile.githubUrl,
    profile.linkedinUrl,
    profile.portfolioUrl,
    profile.behanceUrl,
    profile.researchGateUrl,
    profile.ssrnUrl,
  ];

  if (profile.socialLinks && typeof profile.socialLinks === "object") {
    candidates.push(
      profile.socialLinks.github,
      profile.socialLinks.linkedin,
      profile.socialLinks.leetcode,
      profile.socialLinks.codeforces,
      profile.socialLinks.portfolio,
      profile.socialLinks.twitter,
      profile.socialLinks.behance,
      profile.socialLinks.researchgate,
      profile.socialLinks.ssrn
    );
  }

  const unique = new Set<string>();
  for (const entry of candidates) {
    if (hasText(entry)) {
      unique.add((entry as string).trim().toLowerCase());
    }
  }
  return unique.size;
}

/**
 * Clamps a numeric score to [0, 100] and rounds to the nearest integer.
 */
export function clampProfileStrength(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Computes detailed section-by-section breakdown for Profile Strength (total weight = 100).
 */
export function getProfileStrengthBreakdown(
  profile:
    | ProfileStrengthInput
    | StudentProfile
    | RecruiterStudentCandidate
    | Omit<RecruiterStudentCandidate, "profileCompletion">
    | null
    | undefined
): ProfileStrengthCriterion[] {
  if (!profile || typeof profile !== "object") {
    return [];
  }

  const p = profile as ProfileStrengthInput;

  const basicEarned =
    (hasText(p.name) ? 5 : 0) +
    (hasText(p.avatar) ? 5 : 0) +
    (hasText(p.headline) ? 5 : 0);

  const aboutEarned =
    (hasText(p.location) ? 5 : 0) +
    (hasText(p.bio) ? 10 : 0);

  const academicEarned =
    (hasText(p.university) ? 5 : 0) +
    (hasText(p.degree) ? 5 : 0) +
    (hasText(p.specialization) || hasText(p.branch) ? 5 : 0) +
    (hasValidCgpa(p.cgpa) ? 3 : 0) +
    (hasValidGraduationYear(p.graduationYear) ? 2 : 0);

  const skillsCount = countUniqueSkills(p.skills);
  const skillsEarned = (Math.min(skillsCount, 5) / 5) * 15;

  const hasResume = hasResumeAttached(p);
  const resumeEarned = hasResume ? 15 : 0;

  const projectsCount = countValidItems(p.projects);
  const projectsEarned = (Math.min(projectsCount, 2) / 2) * 10;

  const certsCount = countValidItems(p.certifications);
  const certsEarned = certsCount >= 1 ? 5 : 0;

  const linksCount = countExternalLinks(p);
  const linksEarned = linksCount >= 1 ? 5 : 0;

  return [
    {
      id: "basic_info",
      label: "Name, Photo & Headline",
      weight: 15,
      earned: basicEarned,
      completed: basicEarned === 15,
      hint: "Add your full name, photo, and public headline",
      tabTarget: "profile",
    },
    {
      id: "about",
      label: "Bio & Location",
      weight: 15,
      earned: aboutEarned,
      completed: aboutEarned === 15,
      hint: "Add your location and a short bio summary",
      tabTarget: "profile",
    },
    {
      id: "academics",
      label: "Academic Credentials",
      weight: 20,
      earned: academicEarned,
      completed: academicEarned === 20,
      hint: "Complete university, degree, branch, CGPA, and grad year",
      tabTarget: "profile",
    },
    {
      id: "skills",
      label: "Core Skills (5+)",
      weight: 15,
      earned: skillsEarned,
      completed: skillsCount >= 5,
      hint:
        skillsCount === 0
          ? "Add at least 5 core skills"
          : `Add ${Math.max(0, 5 - skillsCount)} more skill${5 - skillsCount === 1 ? "" : "s"}`,
      tabTarget: "overview",
    },
    {
      id: "resume",
      label: "Resume Uploaded",
      weight: 15,
      earned: resumeEarned,
      completed: hasResume,
      hint: "Upload a current PDF or DOCX resume",
      tabTarget: "resume",
    },
    {
      id: "projects",
      label: "Proof-of-Work Projects (2+)",
      weight: 10,
      earned: projectsEarned,
      completed: projectsCount >= 2,
      hint:
        projectsCount === 0
          ? "Add at least 2 projects or case studies"
          : "Add 1 more proof-of-work project",
      tabTarget: "projects",
    },
    {
      id: "certifications",
      label: "Certifications",
      weight: 5,
      earned: certsEarned,
      completed: certsCount >= 1,
      hint: "Add a verified certification or credential",
      tabTarget: "certifications",
    },
    {
      id: "links",
      label: "Portfolio or Social Links",
      weight: 5,
      earned: linksEarned,
      completed: linksCount >= 1,
      hint: "Link your GitHub, LinkedIn, or portfolio",
      tabTarget: "profile",
    },
  ];
}

export const DASHBOARD_PROFILE_STRENGTH_HIDE_THRESHOLD = 90;

/**
 * Determines whether the Student Dashboard Profile Strength card should be displayed.
 * Preserves the loading state before data settles and hides once strength reaches 90%+.
 */
export function shouldShowDashboardProfileStrengthCard({
  strength,
  isLoading,
  hasData,
}: {
  strength: number | null | undefined;
  isLoading: boolean;
  hasData: boolean;
}): boolean {
  if (isLoading) {
    return true;
  }
  if (!hasData || typeof strength !== "number" || !Number.isFinite(strength)) {
    return false;
  }
  return strength < DASHBOARD_PROFILE_STRENGTH_HIDE_THRESHOLD;
}

/**
 * Single source of truth for student profile strength (clamped to 0–100 and rounded to an integer).
 */
export function getProfileStrength(
  profile:
    | ProfileStrengthInput
    | StudentProfile
    | RecruiterStudentCandidate
    | Omit<RecruiterStudentCandidate, "profileCompletion">
    | null
    | undefined
): number {
  if (!profile || typeof profile !== "object") {
    return 0;
  }

  const breakdown = getProfileStrengthBreakdown(profile);
  const rawTotal = breakdown.reduce((sum, item) => sum + item.earned, 0);
  return clampProfileStrength(rawTotal);
}


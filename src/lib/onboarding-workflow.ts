import type { StudentProfile, VerificationStatus } from "@/types";

/**
 * Explicit workflow step states for onboarding progression.
 */
export type WorkflowStepState =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "REJECTED"
  | "PENDING_REVIEW"
  | "BLOCKED";

export type OnboardingView =
  | "verify_options"
  | "verify_personal_email"
  | "profile"
  | "overview";

export type RequestedOnboardingStep = "verification" | "profile" | "overview" | null;

export interface OnboardingStepStates {
  step1: WorkflowStepState;
  step2: WorkflowStepState;
  step3: WorkflowStepState;
  step4: WorkflowStepState;
}

/**
 * Verification statuses that explicitly block progression past Step 2.
 */
export const NON_APPROVED_VERIFICATION_STATUSES: ReadonlySet<string> = new Set([
  "not_submitted",
  "verification_failed",
  "rejected",
  "pending",
  "under_review",
  "manual_review_requested",
  "needs_information",
]);

/**
 * Single authoritative check for whether a student has satisfied the
 * mandatory Step 2 verification prerequisite.
 *
 * CRITICAL BUSINESS RULE:
 * - Only an explicitly persisted `"approved"` (or canonical `"VERIFIED"`)
 *   verification outcome satisfies Step 2.
 * - Never infer approval from university email format, document upload,
 *   account creation, pending review, manual review request, or failure states.
 */
export function isStudentVerificationApproved(
  student: Pick<StudentProfile, "verificationStatus"> | null | undefined
): boolean {
  if (!student || !student.verificationStatus) {
    return false;
  }
  const normalized = String(student.verificationStatus).trim();
  if (NON_APPROVED_VERIFICATION_STATUSES.has(normalized.toLowerCase())) {
    return false;
  }
  return normalized === "approved" || normalized.toUpperCase() === "VERIFIED";
}

/**
 * Maps a student's backend verificationStatus to an explicit Step 2 WorkflowStepState.
 */
export function getVerificationStepState(
  verificationStatus: VerificationStatus | string | null | undefined
): WorkflowStepState {
  if (!verificationStatus) return "NOT_STARTED";
  const normalized = String(verificationStatus).trim().toLowerCase();

  if (normalized === "approved" || normalized === "verified") {
    return "COMPLETED";
  }
  if (normalized === "verification_failed") {
    return "FAILED";
  }
  if (normalized === "rejected") {
    return "REJECTED";
  }
  if (
    normalized === "pending" ||
    normalized === "under_review" ||
    normalized === "manual_review_requested" ||
    normalized === "needs_information"
  ) {
    return "PENDING_REVIEW";
  }
  if (normalized === "not_submitted") {
    return "IN_PROGRESS";
  }
  return "NOT_STARTED";
}

/**
 * Determines whether Step 3 (Profile Completion) is genuinely completed.
 * Cannot be true unless Step 2 (Verification) is also approved.
 */
export function isProfileStepCompleted(
  student:
    | Pick<StudentProfile, "verificationStatus" | "onboardingCompleted" | "accountStatus">
    | null
    | undefined
): boolean {
  if (!student || !isStudentVerificationApproved(student)) {
    return false;
  }
  return student.onboardingCompleted === true;
}

/**
 * Computes the state of all 4 onboarding steps.
 */
export function getOnboardingStepStates(
  student:
    | Pick<StudentProfile, "verificationStatus" | "onboardingCompleted" | "accountStatus">
    | null
    | undefined
): OnboardingStepStates {
  if (!student) {
    return {
      step1: "NOT_STARTED",
      step2: "BLOCKED",
      step3: "BLOCKED",
      step4: "BLOCKED",
    };
  }

  const step2 = getVerificationStepState(student.verificationStatus);
  const step2Approved = step2 === "COMPLETED";
  const step3Completed = isProfileStepCompleted(student);

  return {
    step1: "COMPLETED",
    step2,
    step3: !step2Approved ? "BLOCKED" : step3Completed ? "COMPLETED" : "IN_PROGRESS",
    step4: !step2Approved || !step3Completed ? "BLOCKED" : "COMPLETED",
  };
}

/**
 * Resolves the allowed onboarding view based strictly on backend eligibility,
 * preventing URL query parameters or stale state from skipping mandatory steps.
 */
export function resolveAllowedOnboardingView(
  student:
    | Pick<StudentProfile, "verificationStatus" | "onboardingCompleted" | "accountStatus">
    | null
    | undefined,
  requestedStep?: RequestedOnboardingStep,
  currentSubView?: OnboardingView
): OnboardingView {
  // Rule 1: Unverified students MUST remain on Step 2 regardless of query params.
  if (!isStudentVerificationApproved(student)) {
    if (currentSubView === "verify_personal_email") {
      return "verify_personal_email";
    }
    return "verify_options";
  }

  // Rule 2: Verified students who haven't completed their profile MUST remain on Step 3.
  if (!isProfileStepCompleted(student)) {
    if (requestedStep === "verification") {
      return "verify_options";
    }
    return "profile";
  }

  // Rule 3: Verified AND profile-completed students can view Step 4 (or edit Step 3 if requested).
  if (requestedStep === "profile") {
    return "profile";
  }
  if (requestedStep === "verification") {
    return "verify_options";
  }
  return "overview";
}

/**
 * Resolves whether OnboardingGuard must redirect a student away from /dashboard/**.
 * Returns null only when both Step 2 (Verification) and Step 3 (Profile) are satisfied.
 */
export function getDashboardOnboardingRedirect(
  student:
    | Pick<StudentProfile, "verificationStatus" | "onboardingCompleted" | "accountStatus">
    | null
    | undefined
): string | null {
  if (!student) {
    return "/login";
  }
  if (!isStudentVerificationApproved(student)) {
    return "/onboarding?step=verification";
  }
  if (!isProfileStepCompleted(student)) {
    return "/onboarding?step=profile";
  }
  return null;
}

/**
 * Backend transition guard for StudentProfile updates.
 * Prevents completing profile/onboarding when Step 2 verification is not approved.
 */
export function validateProfileCompletionTransition(
  existingStudent: Pick<StudentProfile, "verificationStatus"> | null | undefined,
  updates: Partial<StudentProfile>
): { allowed: true } | { allowed: false; error: string; code: "VERIFICATION_REQUIRED" } {
  const attemptsProfileCompletion =
    updates.onboardingCompleted === true ||
    updates.accountStatus === "profile_complete" ||
    updates.accountStatus === "onboarding_complete";

  if (!attemptsProfileCompletion) {
    return { allowed: true };
  }

  // Never trust frontend-provided verificationStatus in updates; check persisted state.
  if (!isStudentVerificationApproved(existingStudent)) {
    return {
      allowed: false,
      error:
        "Student verification must be approved before completing profile or onboarding.",
      code: "VERIFICATION_REQUIRED",
    };
  }

  return { allowed: true };
}

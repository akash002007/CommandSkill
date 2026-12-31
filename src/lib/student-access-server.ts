import { StudentProfile } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "./server-store";
import { getAuthenticatedStudent, getAuthenticatedUser } from "./supabase/server";
import { canAccessStudentFeatures, normalizeVerificationStatus } from "./student-access-policy";

/**
 * Centralized API route authorization helper.
 * Reusable across all sensitive student write/read endpoints.
 * Returns 403 Forbidden with standard code and message when verification is required.
 */
export async function requireVerifiedStudent(
  req: NextRequest,
  explicitStudentId?: string
): Promise<
  | { authorized: true; student: StudentProfile }
  | { authorized: false; errorResponse: NextResponse }
> {
  const auth = await getAuthenticatedStudent(req);
  if (!auth.student) {
    return { authorized: false, errorResponse: NextResponse.json(
      { error: auth.error || "Sign in required." }, { status: auth.status || 401 }
    ) };
  }
  const studentId = auth.student.id;
  if (explicitStudentId && studentId !== explicitStudentId) {
    return { authorized: false, errorResponse: NextResponse.json(
      { error: "Account mismatch." }, { status: 403 }
    ) };
  }

  const student = ServerStore.getStudentProfileById(studentId);
  if (!student) {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          code: "STUDENT_NOT_FOUND",
          error: "Student profile not found.",
        },
        { status: 404 }
      ),
    };
  }

  const hasFeatureAccess = canAccessStudentFeatures(student);
  if (!hasFeatureAccess) {
    const norm = normalizeVerificationStatus(student.verificationStatus);
    let message = "Student verification is required to perform this action.";

    if (norm === "MANUAL_REVIEW_REQUESTED" || norm === "UNDER_REVIEW") {
      message = "Your account is currently under verification review.";
    } else if (norm === "REJECTED") {
      message = student.rejectionReason
        ? `Your verification request was rejected: ${student.rejectionReason}`
        : "Your verification request was rejected. Please submit a new verification attempt.";
    } else if (norm === "VERIFICATION_FAILED") {
      message = "Your automated verification failed. Please try again or request manual review.";
    }

    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          code: "VERIFICATION_REQUIRED",
          message,
          verificationStatus: student.verificationStatus,
          accountAccessStatus: student.accountAccessStatus || "RESTRICTED",
        },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    student,
  };
}

// Shared APIs retain their existing staff permissions. Students need verified access.
export async function studentFeatureDenial(req: NextRequest) {
  const { user, error, status } = await getAuthenticatedUser(req, undefined, false);
  if (!user) return NextResponse.json({ error }, { status: status || 401 });
  if (user.role.toUpperCase() !== "STUDENT") return null;
  const check = await requireVerifiedStudent(req, user.id);
  return check.authorized ? null : check.errorResponse;
}

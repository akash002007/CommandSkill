import { careerGoalsSchema } from "@/lib/career-goals";
import { isDemoAccount } from "@/lib/demo-accounts";
import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/supabase/server";
import { ServerStore } from "@/lib/server-store";
import { validateProfileCompletionTransition } from "@/lib/onboarding-workflow";
import type { StudentProfile } from "@/types";

const ALLOWED_STUDENT_PROFILE_FIELDS = new Set<keyof StudentProfile>([
  "name",
  "avatar",
  "headline",
  "university",
  "academicStream",
  "degree",
  "branch",
  "specialization",
  "yearOfStudy",
  "graduationYear",
  "cgpa",
  "location",
  "bio",
  "phone",
  "personalEmail",
  "status",
  "skills",
  "resume",
  "projects",
  "certifications",
  "socialLinks",
  "accountStatus",
  "onboardingCompleted",
]);

async function handlePATCH(request: NextRequest) {
  const auth = await getAuthenticatedStudent(request);
  if (!auth.student) {
    return NextResponse.json(
      { success: false, error: auth.error || "Unauthorized" },
      { status: auth.status || 401 }
    );
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const sanitizedUpdates: Partial<StudentProfile> = {};
    if ("careerGoals" in body && !isDemoAccount(auth.student.id)) {
      const parsed = careerGoalsSchema.safeParse(body.careerGoals);
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: "Invalid career goals." }, { status: 400 });
      }
      sanitizedUpdates.careerGoals = parsed.data;
    }
    for (const [key, value] of Object.entries(body)) {
      if (ALLOWED_STUDENT_PROFILE_FIELDS.has(key as keyof StudentProfile)) {
        (sanitizedUpdates as Record<string, unknown>)[key] = value;
      }
    }

    const existingStudent = ServerStore.getStudentProfileById(auth.student.id);
    if (!existingStudent) {
      return NextResponse.json(
        { success: false, error: "Student profile not found" },
        { status: 404 }
      );
    }

    // Backend authoritative enforcement: block Step 3/4 completion until Step 2 verification is approved
    const transition = validateProfileCompletionTransition(existingStudent, sanitizedUpdates);
    if (!transition.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: transition.error,
          code: transition.code,
        },
        { status: 403 }
      );
    }

    const updated = ServerStore.updateStudentProfile(auth.student.id, sanitizedUpdates);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Student profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      student: { ...updated, role: "STUDENT" },
    });
  } catch (err) {
    console.error("[PATCH /api/student/profile] Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to update student profile" },
      { status: 500 }
    );
  }
}

export const PATCH = withWorkspace(handlePATCH);

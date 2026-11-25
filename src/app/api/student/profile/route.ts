import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/supabase/server";
import { ServerStore } from "@/lib/server-store";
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

export async function PATCH(request: NextRequest) {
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
    for (const [key, value] of Object.entries(body)) {
      if (ALLOWED_STUDENT_PROFILE_FIELDS.has(key as keyof StudentProfile)) {
        (sanitizedUpdates as Record<string, unknown>)[key] = value;
      }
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


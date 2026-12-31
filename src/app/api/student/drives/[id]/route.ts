import { withWorkspace } from "@/lib/workspace-route";
import { requireVerifiedStudent } from "@/lib/student-access-server";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/supabase/server";
import {
  getRecruitmentDriveById,
  getStagesForDrive,
  getStudentApplicationForDrive,
} from "@/lib/recruitment-store";
import { evaluateCandidateEligibility } from "@/lib/eligibility-engine";
import { ServerStore } from "@/lib/server-store";

async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await requireVerifiedStudent(request);
  if (!access.authorized) return access.errorResponse;
  try {
    const auth = await getAuthenticatedStudent(request);
    if (!auth.student) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { id } = await params;
    const drive = getRecruitmentDriveById(id);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }

    const stages = getStagesForDrive(drive.id);
    const existingApplication = getStudentApplicationForDrive(auth.student.id, drive.id);

    // Fetch student profile for eligibility calculation
    let studentProfile: any = ServerStore.getStudentProfileById(auth.student.id);
    if (!studentProfile) return NextResponse.json({ error: "Student profile not found." }, { status: 404 });

    const eligibility = evaluateCandidateEligibility(studentProfile, drive.eligibilityCriteria);

    return NextResponse.json({
      success: true,
      drive: {
        ...drive,
        stages,
      },
      userApplication: existingApplication || null,
      eligibility,
      studentProfileSummary: {
        degree: studentProfile.degree,
        branch: studentProfile.branch || studentProfile.specialization,
        cgpa: studentProfile.cgpa,
        graduationYear: studentProfile.graduationYear,
        backlogs: studentProfile.backlogs || 0,
        skills: studentProfile.skills || [],
        hasResume: !!studentProfile.resume,
      },
    });
  } catch (err) {
    console.error("[GET /api/student/drives/[id]] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export const GET = withWorkspace(handleGET);

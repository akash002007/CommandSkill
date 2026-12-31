import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedRecruiter, AuthenticatedUser } from "@/lib/supabase/server";
import { authorizeResourceAccess } from "@/lib/authorization";
import {
  getRecruitmentDriveById,
  saveRecruitmentDrive,
  deleteRecruitmentDrive,
  logRecruiterAction,
  resolveDriveCompanyId,
} from "@/lib/recruitment-store";

function hasDriveAccess(recruiter: AuthenticatedUser, drive: any): boolean {
  const companyId = recruiter.company_id || (recruiter.id === "recruiter_01" ? "comp_stripe" : undefined);
  return authorizeResourceAccess(
    { ...recruiter, company_id: companyId },
    { companyId: resolveDriveCompanyId(drive) }
  );
}

async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { id } = await params;
    const drive = getRecruitmentDriveById(id);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }
    if (!hasDriveAccess(auth.recruiter, drive)) {
      return NextResponse.json({ error: "Forbidden: Unauthorized access to recruitment drive." }, { status: 403 });
    }

    return NextResponse.json({ success: true, drive });
  } catch (err) {
    console.error("[GET /api/recruiter/drives/[id]] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { id } = await params;
    const drive = getRecruitmentDriveById(id);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }
    if (!hasDriveAccess(auth.recruiter, drive)) {
      return NextResponse.json({ error: "Forbidden: Unauthorized access to modify recruitment drive." }, { status: 403 });
    }

    const body = await request.json();
    const { id: _id, companyId: _cid, createdBy: _cb, ...safeUpdates } = body || {};
    const previousStatus = drive.status;

    // Apply updates
    Object.assign(drive, safeUpdates);
    drive.updatedAt = new Date().toISOString();

    saveRecruitmentDrive(drive);

    logRecruiterAction({
      driveId: drive.id,
      driveTitle: drive.title,
      actorId: auth.recruiter.id,
      actorName: auth.recruiter.name || "Barun",
      actorRole: "RECRUITER",
      action: body.status && body.status !== previousStatus ? `DRIVE_STATUS_${body.status}` : "DRIVE_UPDATED",
      targetType: "DRIVE",
      targetId: drive.id,
      targetName: drive.title,
      previousState: previousStatus,
      newState: drive.status,
      details: `Updated recruitment drive "${drive.title}". Current status: ${drive.status}.`,
    });

    return NextResponse.json({ success: true, drive });
  } catch (err) {
    console.error("[PATCH /api/recruiter/drives/[id]] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

async function handleDELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { id } = await params;
    const drive = getRecruitmentDriveById(id);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }
    if (!hasDriveAccess(auth.recruiter, drive)) {
      return NextResponse.json({ error: "Forbidden: Unauthorized access to delete recruitment drive." }, { status: 403 });
    }

    deleteRecruitmentDrive(id);

    logRecruiterAction({
      driveId: id,
      driveTitle: drive.title,
      actorId: auth.recruiter.id,
      actorName: auth.recruiter.name || "Barun",
      actorRole: "RECRUITER",
      action: "DRIVE_DELETED",
      targetType: "DRIVE",
      targetId: id,
      targetName: drive.title,
      previousState: drive.status,
      newState: "DELETED",
      details: `Deleted recruitment drive "${drive.title}".`,
    });

    return NextResponse.json({ success: true, message: "Drive deleted successfully." });
  } catch (err) {
    console.error("[DELETE /api/recruiter/drives/[id]] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export const GET = withWorkspace(handleGET);
export const PATCH = withWorkspace(handlePATCH);
export const DELETE = withWorkspace(handleDELETE);

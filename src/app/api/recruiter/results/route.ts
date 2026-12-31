import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedRecruiter } from "@/lib/supabase/server";
import { authorizeResourceAccess } from "@/lib/authorization";
import {
  getRecruitmentResults,
  publishRecruitmentResults,
  getRecruitmentDriveById,
  resolveDriveCompanyId,
} from "@/lib/recruitment-store";

async function handleGET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const driveId = searchParams.get("driveId");

    if (!driveId) {
      return NextResponse.json({ error: "driveId query parameter is required." }, { status: 400 });
    }

    const drive = getRecruitmentDriveById(driveId);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }
    const companyId =
      auth.recruiter.company_id || (auth.recruiter.id === "recruiter_01" ? "comp_stripe" : undefined);
    if (
      !authorizeResourceAccess(
        { ...auth.recruiter, company_id: companyId },
        { companyId: resolveDriveCompanyId(drive) }
      )
    ) {
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to view results for this drive." },
        { status: 403 }
      );
    }

    const results = getRecruitmentResults(driveId);
    return NextResponse.json({ success: true, results });
  } catch (err) {
    console.error("[GET /api/recruiter/results] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const body = await request.json();
    const { driveId, finalRoster } = body;

    if (!driveId || !finalRoster || !Array.isArray(finalRoster)) {
      return NextResponse.json(
        { error: "driveId and finalRoster array are required." },
        { status: 400 }
      );
    }

    const drive = getRecruitmentDriveById(driveId);
    if (!drive) {
      return NextResponse.json({ error: "Recruitment drive not found." }, { status: 404 });
    }
    const companyId =
      auth.recruiter.company_id || (auth.recruiter.id === "recruiter_01" ? "comp_stripe" : undefined);
    if (
      !authorizeResourceAccess(
        { ...auth.recruiter, company_id: companyId },
        { companyId: resolveDriveCompanyId(drive) }
      )
    ) {
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to publish results for this drive." },
        { status: 403 }
      );
    }

    const publisherName = auth.recruiter.name || "Barun";
    const publishedResult = publishRecruitmentResults(driveId, publisherName, finalRoster);

    if (!publishedResult) {
      return NextResponse.json({ error: "Failed to publish recruitment results." }, { status: 500 });
    }

    return NextResponse.json({ success: true, results: publishedResult });
  } catch (err) {
    console.error("[POST /api/recruiter/results] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export const GET = withWorkspace(handleGET);
export const POST = withWorkspace(handlePOST);

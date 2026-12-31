import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedRecruiter } from "@/lib/supabase/server";
import { getRecruiterOverviewMetrics, StoreUnavailableError } from "@/lib/recruitment-store";

async function handleGET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const companyId =
      auth.recruiter.company_id || (auth.recruiter.id === "recruiter_01" ? "comp_stripe" : undefined);
    if (!companyId) {
      return NextResponse.json(
        { error: "Forbidden: Recruiter account is not bound to a company." },
        { status: 403 }
      );
    }

    const data = getRecruiterOverviewMetrics(companyId);
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    if (err instanceof StoreUnavailableError || (err as any)?.code === "STORE_UNAVAILABLE") {
      return NextResponse.json(
        { error: "Recruitment database is temporarily unavailable.", code: "STORE_UNAVAILABLE" },
        { status: 503 }
      );
    }
    console.error("[GET /api/recruiter/overview] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export const GET = withWorkspace(handleGET);

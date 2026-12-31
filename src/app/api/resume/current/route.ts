import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getActiveResumeRecord, getResumeHistory } from "@/lib/server-store";

async function handleGET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get("userId") || "std_default_01";

  const activeRecord = getActiveResumeRecord(userId);
  const history = getResumeHistory(userId);

  return NextResponse.json({
    success: true,
    hasActiveResume: Boolean(activeRecord),
    activeResume: activeRecord,
    historyCount: history.length,
  });
}

export const GET = withWorkspace(handleGET);

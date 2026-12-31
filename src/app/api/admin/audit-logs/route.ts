import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";
import { requireRole } from "@/lib/authorization";

async function handleGET(req: NextRequest) {
  const { errorResponse } = await requireRole(req, [
    "PLATFORM_ADMIN",
    "SUPER_ADMIN",
    "COLLEGE_ADMIN",
    "VERIFICATION_OFFICER",
    "ADMIN",
  ]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("query") || searchParams.get("search") || undefined;
  const action = searchParams.get("action") || undefined;

  const logs = ServerStore.getAuditLogs({ search, action });

  return NextResponse.json({ success: true, count: logs.length, logs });
}

export const GET = withWorkspace(handleGET);

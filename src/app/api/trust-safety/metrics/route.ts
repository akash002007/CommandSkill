import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { TrustSafetyEngine } from "@/lib/trust-safety-engine";
import { requireRole } from "@/lib/authorization";

async function handleGET(req: NextRequest) {
  const { errorResponse } = await requireRole(req, [
    "PLATFORM_ADMIN",
    "SUPER_ADMIN",
    "ADMIN",
    "VERIFICATION_OFFICER",
    "COLLEGE_ADMIN",
  ]);
  if (errorResponse) return errorResponse;

  const metrics = TrustSafetyEngine.getMetrics();
  return NextResponse.json({
    success: true,
    metrics,
  });
}

export const GET = withWorkspace(handleGET);

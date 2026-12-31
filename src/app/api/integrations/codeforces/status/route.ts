import { withWorkspace } from "@/lib/workspace-route";
import { requireVerifiedStudent } from "@/lib/student-access-server";
import { NextRequest, NextResponse } from "next/server";
import { getCodeforcesConnection, getCodeforcesDNA } from "@/lib/server-store";
import { getAuthenticatedUser, unauthorizedResponse } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

async function handleGET(request: NextRequest) {
  const access = await requireVerifiedStudent(request);
  if (!access.authorized) return access.errorResponse;
  try {
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return unauthorizedResponse();
    }

    const connection = getCodeforcesConnection(authUser.userId);
    const dna = getCodeforcesDNA(authUser.userId);

    return NextResponse.json({
      success: true,
      connected: Boolean(connection && connection.status === "VERIFIED"),
      connection,
      dna,
    });
  } catch (err: any) {
    console.error("[Codeforces Status] API Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch Codeforces status." },
      { status: 500 }
    );
  }
}

export const GET = withWorkspace(handleGET);

import { withWorkspace } from "@/lib/workspace-route";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";

async function handlePOST(
  req: NextRequest,
  { params }: { params: Promise<{ verificationId: string }> }
) {
  const auth = await getAuthenticatedUser(req, ["ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN", "VERIFICATION_OFFICER"], false);
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
  const { verificationId } = await params;
  const decodedId = decodeURIComponent(verificationId);
  const body = await req.json();
  const requirements = body.requirements || ["Updated fee receipt"];
  const message = body.message?.trim() || "Please provide clearer documentation to complete verification.";
  const adminName = body.adminName || "Priya Menon";

  const result = ServerStore.requestInformation(decodedId, requirements, message, adminName);

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Failed to request information. Verification record not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    message: `Requested additional information for ${decodedId}.`,
    request: result.request,
  });
}

export const POST = withWorkspace(handlePOST);

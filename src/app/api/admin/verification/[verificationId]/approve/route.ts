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
  const body = await req.json().catch(() => ({}));
  const adminName = body.adminName || "Priya Menon";
  const adminNotes = body.adminNotes || undefined;

  const result = ServerStore.approveVerification(decodedId, adminName, adminNotes);

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Failed to approve verification request. Record not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    message: `Verification request ${decodedId} approved successfully. Student account verified.`,
    request: result.request,
  });
}

export const POST = withWorkspace(handlePOST);

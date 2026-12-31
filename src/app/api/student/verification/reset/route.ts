import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";
import { getAuthenticatedStudent } from "@/lib/supabase/server";

async function handlePOST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedStudent(req);
    if (!auth.student) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    const studentId = auth.student.id;

    const result = ServerStore.resetVerificationForResubmission(studentId);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to reset verification." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      status: "UNVERIFIED",
      verificationStatus: "not_submitted",
      accountAccessStatus: "RESTRICTED",
      student: result.student,
      message: "Ready for a new verification attempt. Account remains restricted until verified.",
    });
  } catch (err: any) {
    console.error("Verification reset error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error during verification reset." },
      { status: 500 }
    );
  }
}

export const POST = withWorkspace(handlePOST);

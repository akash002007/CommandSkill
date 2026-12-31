import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";

async function handleGET(
  req: NextRequest,
  { params }: { params: Promise<{ verificationId: string }> }
) {
  const { verificationId } = await params;
  const decodedId = decodeURIComponent(verificationId);
  const request = ServerStore.getVerificationRequestById(decodedId);

  if (!request) {
    return NextResponse.json(
      { success: false, error: "Verification request not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, request });
}

async function handlePATCH(
  req: NextRequest,
  { params }: { params: Promise<{ verificationId: string }> }
) {
  const { verificationId } = await params;
  const decodedId = decodeURIComponent(verificationId);
  const body = await req.json();

  if (body.checklist) {
    ServerStore.updateChecklist(decodedId, body.checklist);
  }

  const updated = ServerStore.getVerificationRequestById(decodedId);
  return NextResponse.json({ success: true, request: updated });
}

export const GET = withWorkspace(handleGET);
export const PATCH = withWorkspace(handlePATCH);

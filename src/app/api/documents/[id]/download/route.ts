import { withWorkspace } from "@/lib/workspace-route";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";
import { DocumentAccessPolicy } from "@/lib/document-access-policy";

async function handleGET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Missing document access token." },
        { status: 401 }
      );
    }

    // Verify token signature and expiration
    const verification = DocumentAccessPolicy.verifyAccessToken(id, token);
    if (!verification.valid) {
      return NextResponse.json(
        { success: false, error: verification.error || "Invalid or expired access token." },
        { status: 403 }
      );
    }

    const doc = ServerStore.getDocumentById(id);
    if (!doc) {
      return NextResponse.json(
        { success: false, error: "Document not found." },
        { status: 404 }
      );
    }

    const { user } = await getAuthenticatedUser(req, undefined, false);
    if (!user || verification.userId !== user.id || !DocumentAccessPolicy.canDownloadDocument(user, doc)) {
      return NextResponse.json({ error: "Document access denied." }, { status: 403 });
    }
    const buffer = ServerStore.getDocumentBuffer(id);
    if (!buffer) {
      return NextResponse.json({ error: "Original file unavailable. Please upload it again." }, { status: 404 });
    }

    // Audit log download
    ServerStore.addAuditLog({
      admin: verification.userId || "Authorized User",
      action: "DOCUMENT_DOWNLOADED" as any,
      student: doc.studentName || doc.userId,
      previousStatus: doc.verificationStatus,
      newStatus: doc.verificationStatus,
      ipSessionRef: "127.0.0.1 / api_documents_download",
      details: `Served document buffer for ${doc.fileName} (${doc.documentType}) using verified access token.`,
    });

    const previewable = ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(doc.mimeType);
    const isInline = previewable && searchParams.get("inline") === "true";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": previewable ? doc.mimeType : "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Content-Length": buffer.length.toString(),
        "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename="${encodeURIComponent(doc.fileName)}"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (err: any) {
    console.error("Document download error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to download document." },
      { status: 500 }
    );
  }
}

export const GET = withWorkspace(handleGET);

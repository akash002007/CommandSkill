import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { DocumentAccessPolicy } from "@/lib/document-access-policy";

async function handleGET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user } = await getAuthenticatedUser(req, undefined, false);
    if (!user) return NextResponse.json({ success: false, error: "Sign in required." }, { status: 401 });

    const doc = ServerStore.getDocumentById(id);
    if (!doc) {
      return NextResponse.json(
        { success: false, error: "Document not found." },
        { status: 404 }
      );
    }

    const policyUser = user || { id: "anonymous", role: "GUEST" };

    // 1. Can view/download check
    if (!DocumentAccessPolicy.canDownloadDocument(policyUser, doc)) {
      return NextResponse.json(
        {
          success: false,
          error:
            doc.isSensitive && ["RECRUITER", "COMPANY_ADMIN"].includes((policyUser.role || "").toUpperCase())
              ? "Access denied: Recruiters are not permitted to access student sensitive identity documents."
              : "Unauthorized to access this document.",
        },
        { status: 403 }
      );
    }

    const original = ServerStore.getDocumentBuffer(id);
    if (!original) {
      return NextResponse.json({ success: false, error: "Original file unavailable. Please upload it again." }, { status: 404 });
    }

    if (req.nextUrl.searchParams.get("thumbnail") === "1") {
      if (!["image/png", "image/jpeg", "image/webp"].includes(doc.mimeType)) {
        return new NextResponse(null, { status: 415 });
      }
      return new NextResponse(new Uint8Array(original), { headers: {
        "Content-Type": doc.mimeType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      } });
    }

    // 2. Generate short-lived signed access token (15 minutes)
    const token = DocumentAccessPolicy.generateAccessToken(id, policyUser, 900);
    const accessUrl = `/api/documents/${id}/download?token=${encodeURIComponent(token)}`;

    // Audit log access
    ServerStore.addAuditLog({
      admin: policyUser.id,
      action: "DOCUMENT_ACCESSED" as any,
      student: doc.studentName || doc.userId,
      previousStatus: doc.verificationStatus,
      newStatus: doc.verificationStatus,
      ipSessionRef: "127.0.0.1 / api_documents_access",
      details: `Generated temporary secure access URL for ${doc.fileName} (${doc.documentType}). Valid for 15 minutes.`,
    });

    return NextResponse.json({
      success: true,
      documentId: id,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      accessUrl,
      token,
      expiresInSeconds: 900,
    });
  } catch (err: any) {
    console.error("Document access API error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to generate document access authorization." },
      { status: 500 }
    );
  }
}

export const GET = withWorkspace(handleGET);

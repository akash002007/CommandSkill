import { isDemoWorkspace } from "@/lib/workspace-scope";
import { withWorkspace } from "@/lib/workspace-route";
import { getAuthenticatedStudent } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";

async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json();
    const auth = await getAuthenticatedStudent(req);
    if (!auth.student) return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    const studentId = auth.student.id;
    const documentId = body.documentId;
    const reason = body.reason || "Student requested manual review by verification officer.";

    const student = ServerStore.getStudentProfileById(studentId);
    if (!student) {
      return NextResponse.json(
        { success: false, error: "Student profile not found." },
        { status: 404 }
      );
    }

    if (student.verificationStatus === "manual_review_requested" || student.verificationStatus === "under_review") {
      return NextResponse.json({ success: true, student, status: student.verificationStatus.toUpperCase(), verificationStatus: student.verificationStatus });
    }
    if (student.verificationStatus !== "verification_failed") {
      return NextResponse.json({ error: "Upload a document for verification first." }, { status: 409 });
    }
    const document = documentId ? ServerStore.getDocumentById(documentId) : null;
    if (documentId && document?.userId !== studentId) {
      return NextResponse.json({ error: "Document unavailable." }, { status: 404 });
    }

    if (documentId) {
      const docResult = ServerStore.requestManualReview(documentId, studentId, reason);
      if (!docResult.success) {
        return NextResponse.json(
          { success: false, error: docResult.error },
          { status: 400 }
        );
      }
    }

    // 2. Create the manual verification request in the administrative queue
    const nextVerId = `VER-${crypto.randomUUID()}`;
    const nowStr = new Date().toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const manualRequest = {
      verificationId: nextVerId,
      studentId,
      status: "Pending" as const,
      verificationMethod: "Manual Review" as const,
      submittedAt: nowStr,
      riskLevel: "Low" as const,
      priority: "Normal" as const,
      verificationResult: `Student-initiated manual review requested: ${reason}`,
      student: {
        avatar: student.avatar || (isDemoWorkspace() ? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop&q=80" : ""),
        fullName: student.name,
        email: student.email,
        phone: student.phone || (isDemoWorkspace() ? "+1 (555) 342-8921" : ""),
        college: student.university,
        degree: student.degree || (isDemoWorkspace() ? "B.Tech" : ""),
        branch: student.branch || student.specialization || (isDemoWorkspace() ? "Computer Science" : ""),
        year: student.yearOfStudy || (isDemoWorkspace() ? "3rd Year" : ""),
        semester: "5",
        graduationYear: String(student.graduationYear || (isDemoWorkspace() ? 2027 : "")),
        studentId: student.studentId || student.institutionalId || (isDemoWorkspace() ? "CSE2024012" : ""),
        collegeEmail: student.email,
        accountCreatedAt: nowStr,
      },
      academicFields: [
        { label: "College", value: student.university, verified: false },
        { label: "Degree", value: student.degree || (isDemoWorkspace() ? "B.Tech" : ""), verified: false },
        { label: "Branch", value: student.branch || (isDemoWorkspace() ? "Computer Science" : ""), verified: false },
        { label: "Student ID", value: student.studentId || (isDemoWorkspace() ? "CSE2024012" : ""), verified: false },
      ],
      checklist: [
        { id: "c1", label: "Student name matches account", state: "Pending" as const },
        { id: "c2", label: "College name matches submitted information", state: "Pending" as const },
        { id: "c3", label: "Student ID is valid", state: "Pending" as const },
        { id: "c4", label: "Document appears authentic", state: "Pending" as const },
      ],
      document: {
        fileName: document?.fileName || body.documentName || "Verification_Document.pdf",
        uploadDate: nowStr,
        fileSize: document?.fileSize || body.documentSize || "Unknown",
        documentType: "Student Institutional Verification",
        studentNameDetected: student.name,
        collegeNameDetected: student.university,
        fileUrl: "#",
      },
      duplicateCandidates: [],
      timeline: [
        {
          id: `t_${Date.now()}`,
          timestamp: nowStr,
          title: "Manual review requested by candidate",
          actor: student.name,
        },
      ],
    };

    // Add to administrative queue
    ServerStore.addVerificationRequest(manualRequest);

    // Update student profile status
    ServerStore.updateStudentProfile(studentId, {
      verificationStatus: "manual_review_requested",
      accountAccessStatus: "RESTRICTED",
      verificationRequest: {
        id: `req_${nextVerId}`,
        verificationId: nextVerId,
        studentId,
        studentName: student.name,
        university: student.university,
        universityEmail: student.email,
        verificationType: document?.documentType === "COLLEGE_ID" ? "student_id_card" : "payment_receipt",
        status: "pending",
        documentName: document?.fileName || body.documentName || "Verification_Document.pdf",
        documentSize: document?.fileSize || body.documentSize || "Unknown",
        documentUrl: "#",
        submittedAt: nowStr,
      },
    });

    ServerStore.addAuditLog({
      admin: "Student Action",
      action: "STUDENT_REQUESTED_MANUAL_REVIEW" as any,
      student: student.name,
      previousStatus: "verification_failed",
      newStatus: "manual_review_requested",
      ipSessionRef: "127.0.0.1 / api_student_verification_manual_review",
      details: `Student confirmed manual review request for document ${documentId || body.documentName}. Reason: ${reason}`,
    });

    const updatedProfile = ServerStore.getStudentProfileById(studentId);

    return NextResponse.json({
      success: true,
      status: "MANUAL_REVIEW_REQUESTED",
      verificationStatus: "manual_review_requested",
      request: manualRequest,
      student: updatedProfile,
      message: "Your document has been submitted for manual review by a verification officer.",
    });
  } catch (err: any) {
    console.error("Manual review request error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to request manual review." },
      { status: 500 }
    );
  }
}

export const POST = withWorkspace(handlePOST);

import { POST as applyInternship } from "../../app/api/internships/[id]/apply/route";
import { POST as approveReview } from "../../app/api/admin/verification/[verificationId]/approve/route";
import { requireVerifiedStudent } from "../student-access-server";
import { GET as getCareer } from "../../app/api/student/career-dna/route";
import { GET as getSummary } from "../../app/api/career-dna/summary/route";
import { GET as getGitHub } from "../../app/api/integrations/github/status/route";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import {
  getDashboardOnboardingRedirect,
  getOnboardingStepStates,
  getVerificationStepState,
  isProfileStepCompleted,
  isStudentVerificationApproved,
  resolveAllowedOnboardingView,
  validateProfileCompletionTransition,
} from "../onboarding-workflow";
import { ServerStore } from "../server-store";
import { signAccessToken } from "../auth-jwt";
import { PATCH as patchStudentProfile } from "../../app/api/student/profile/route";
import { POST as postStudentVerification } from "../../app/api/student/verification/route";
import { POST as postManualReview } from "../../app/api/student/verification/manual-review/route";
import { middleware } from "../../middleware";
import { defaultStudentUser } from "../../data/mock-users";
import type { StudentProfile, VerificationStatus } from "../../types";

function makeStudent(overrides: Partial<StudentProfile> = {}): StudentProfile {
  return {
    ...defaultStudentUser,
    id: `student_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: "Test Student",
    email: "test.student@gmail.com",
    role: "student",
    university: "Test University",
    hasUniversityEmail: false,
    isUniversityEmail: false,
    accountStatus: "account_created",
    verificationStatus: "not_submitted",
    onboardingCompleted: false,
    skills: [],
    projects: [],
    certifications: [],
    ...overrides,
  };
}

describe("Centralized Student Onboarding Verification Eligibility", () => {
  it("blocks setup before review submission and when more evidence is needed", () => {
    const blockedStatuses: VerificationStatus[] = [
      "not_submitted",
      "verification_failed",
      "rejected",
      "pending",
      "needs_information",
    ];

    for (const status of blockedStatuses) {
      const student = makeStudent({ verificationStatus: status, onboardingCompleted: false });
      assert.equal(
        isStudentVerificationApproved(student),
        false,
        `Status ${status} must NOT be treated as approved`
      );
      assert.equal(
        isProfileStepCompleted(student),
        false,
        `Status ${status} must NOT allow profile completion`
      );
      assert.equal(
        resolveAllowedOnboardingView(student, "profile"),
        "verify_options",
        `?step=profile must redirect ${status} back to Step 2`
      );
      assert.equal(
        resolveAllowedOnboardingView(student, "overview"),
        "verify_options",
        `?step=overview must redirect ${status} back to Step 2`
      );
      assert.equal(
        getDashboardOnboardingRedirect(student),
        "/onboarding?step=verification",
        `Dashboard access for ${status} must redirect to Step 2`
      );

      const states = getOnboardingStepStates(student);
      assert.equal(states.step1, "COMPLETED");
      assert.notEqual(states.step2, "COMPLETED");
      assert.equal(states.step3, "BLOCKED");
      assert.equal(states.step4, "BLOCKED");
    }
  });

  it("keeps active reviews limited through profile completion and reopens verification on rejection", () => {
    for (const status of ["manual_review_requested", "under_review"] as const) {
      const student = makeStudent({ verificationStatus: status, onboardingCompleted: false });
      assert.equal(getOnboardingStepStates(student).step2, "PENDING_REVIEW");
      assert.equal(getOnboardingStepStates(student).step3, "IN_PROGRESS");
      assert.equal(resolveAllowedOnboardingView(student, "verification", "verify_personal_email"), "profile");
      assert.equal(resolveAllowedOnboardingView({ ...student, id: "student_01" }, "verification"), "verify_options");
      assert.equal(resolveAllowedOnboardingView(student, "overview"), "profile");
      assert.equal(isStudentVerificationApproved(student), false);
      student.onboardingCompleted = true;
      assert.equal(resolveAllowedOnboardingView(student, "verification"), "profile");
      assert.equal(resolveAllowedOnboardingView(student, "overview"), "overview");
      student.verificationStatus = "rejected";
      assert.equal(getDashboardOnboardingRedirect(student), "/onboarding?step=verification");
    }
  });

  it("maps Step 2 states accurately for failed, rejected, pending/manual review, and approved", () => {
    assert.equal(getVerificationStepState("not_submitted"), "IN_PROGRESS");
    assert.equal(getVerificationStepState("verification_failed"), "FAILED");
    assert.equal(getVerificationStepState("rejected"), "REJECTED");
    assert.equal(getVerificationStepState("pending"), "PENDING_REVIEW");
    assert.equal(getVerificationStepState("under_review"), "PENDING_REVIEW");
    assert.equal(getVerificationStepState("manual_review_requested"), "PENDING_REVIEW");
    assert.equal(getVerificationStepState("approved"), "COMPLETED");
  });

  it("does not infer approval from institutional email alone unless verificationStatus is approved", () => {
    const unapprovedUniStudent = makeStudent({
      email: "alex@stanford.edu",
      hasUniversityEmail: true,
      isUniversityEmail: true,
      verificationStatus: "not_submitted",
      onboardingCompleted: false,
    });
    assert.equal(isStudentVerificationApproved(unapprovedUniStudent), false);
    assert.equal(resolveAllowedOnboardingView(unapprovedUniStudent, "profile"), "verify_options");
    assert.equal(
      getDashboardOnboardingRedirect(unapprovedUniStudent),
      "/onboarding?step=verification"
    );

    const approvedUniStudent = makeStudent({
      email: "alex@stanford.edu",
      hasUniversityEmail: true,
      isUniversityEmail: true,
      verificationStatus: "approved",
      onboardingCompleted: true,
      accountStatus: "onboarding_complete",
    });
    assert.equal(isStudentVerificationApproved(approvedUniStudent), true);
    assert.equal(isProfileStepCompleted(approvedUniStudent), true);
    assert.equal(resolveAllowedOnboardingView(approvedUniStudent, null), "overview");
    assert.equal(getDashboardOnboardingRedirect(approvedUniStudent), null);
  });

  it("allows Step 3 only after verification approval, and blocks Step 4 until profile is completed", () => {
    const approvedIncomplete = makeStudent({
      verificationStatus: "approved",
      onboardingCompleted: false,
      accountStatus: "account_created",
    });

    assert.equal(isStudentVerificationApproved(approvedIncomplete), true);
    assert.equal(isProfileStepCompleted(approvedIncomplete), false);
    assert.equal(resolveAllowedOnboardingView(approvedIncomplete, null), "profile");
    assert.equal(resolveAllowedOnboardingView(approvedIncomplete, "overview"), "profile");
    assert.equal(getDashboardOnboardingRedirect(approvedIncomplete), "/onboarding?step=profile");

    const states = getOnboardingStepStates(approvedIncomplete);
    assert.equal(states.step2, "COMPLETED");
    assert.equal(states.step3, "IN_PROGRESS");
    assert.equal(states.step4, "BLOCKED");

    const approvedComplete = makeStudent({
      verificationStatus: "approved",
      onboardingCompleted: true,
      accountStatus: "profile_complete",
    });
    assert.equal(resolveAllowedOnboardingView(approvedComplete, null), "overview");
    assert.equal(getDashboardOnboardingRedirect(approvedComplete), null);
  });

  it("handles canonical uppercase STUDENT role from AuthContext without failing eligibility", () => {
    const uppercaseStudent = makeStudent({
      role: "STUDENT",
      verificationStatus: "not_submitted",
      onboardingCompleted: false,
    });
    assert.equal(isStudentVerificationApproved(uppercaseStudent), false);
    assert.equal(resolveAllowedOnboardingView(uppercaseStudent, null), "verify_options");
  });
});

describe("Backend Onboarding Enforcement & API Protection", () => {
  it("blocks validateProfileCompletionTransition when verificationStatus is not approved", () => {
    for (const status of [
      "not_submitted",
      "verification_failed",
      "rejected",
      "pending",
    ] as VerificationStatus[]) {
      const res = validateProfileCompletionTransition(
        { verificationStatus: status },
        { onboardingCompleted: true, accountStatus: "profile_complete" }
      );
      assert.equal(res.allowed, false);
      if (!res.allowed) {
        assert.equal(res.code, "VERIFICATION_REQUIRED");
      }
    }
  });

  it("rejects PATCH /api/student/profile with 403 when unverified student tries to complete profile", async () => {
    const reg = ServerStore.registerUser({
      role: "student",
      name: "Unverified Candidate",
      email: `unverified.${Date.now()}@gmail.com`,
      password: "password123",
      university: "State University",
    });
    assert.ok("user" in reg, "Registration should succeed");
    const student = reg.user as StudentProfile;
    assert.equal(student.verificationStatus, "not_submitted");
    assert.equal(student.onboardingCompleted, false);

    const token = await signAccessToken({
      userId: student.id,
      email: student.email,
      role: "STUDENT",
      name: student.name,
    });

    // Attempt to bypass Step 2 via direct API call (including spoofed verificationStatus)
    const req = new NextRequest("http://localhost:3000/api/student/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        verificationStatus: "approved",
        onboardingCompleted: true,
        accountStatus: "profile_complete",
        bio: "Trying to bypass verification",
      }),
    });

    const response = await patchStudentProfile(req);
    assert.equal(response.status, 403);
    const body = await response.json();
    assert.equal(body.success, false);
    assert.equal(body.code, "VERIFICATION_REQUIRED");

    const persisted = ServerStore.getStudentProfileById(student.id);
    assert.equal(persisted?.verificationStatus, "not_submitted");
    assert.equal(persisted?.onboardingCompleted, false);
  });

  it("allows setup after manual review submission while keeping core features locked", async () => {
    const reg = ServerStore.registerUser({
      role: "student",
      name: "Manual Review Candidate",
      email: `manual.${Date.now()}@gmail.com`,
      password: "password123",
      university: "State University",
    });
    assert.ok("user" in reg);
    const student = reg.user as StudentProfile;

    const token = await signAccessToken({
      userId: student.id,
      email: student.email,
      role: "STUDENT",
      name: student.name,
    });
    // 1. Trigger failed automated verification
    const failReq = new NextRequest("http://localhost:3000/api/student/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        studentId: student.id,
        verificationType: "payment_receipt",
        documentName: "blurry_upload.pdf",
        extractedText: "%PDF-1.4\nRandom unreadable document text without matching student details or institutional receipt",
      }),
    });
    const failRes = await postStudentVerification(failReq);
    assert.equal(failRes.status, 200);
    const failJson = await failRes.json();
    assert.equal(failJson.verificationStatus, "verification_failed");

    let persisted = ServerStore.getStudentProfileById(student.id);
    assert.equal(isStudentVerificationApproved(persisted), false);
    assert.equal(resolveAllowedOnboardingView(persisted, "profile"), "verify_options");

    // 2. Request manual review
    const manualReq = new NextRequest("http://localhost:3000/api/student/verification/manual-review", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        studentId: student.id,
        documentName: "blurry_upload.pdf",
        documentId: failJson.document.id,
        reason: "Automated OCR failed",
      }),
    });
    const manualRes = await postManualReview(manualReq);
    assert.equal(manualRes.status, 200);

    persisted = ServerStore.getStudentProfileById(student.id);
    assert.equal(persisted?.verificationStatus, "manual_review_requested");
    assert.equal(isStudentVerificationApproved(persisted), false);
    assert.equal(resolveAllowedOnboardingView(persisted, "profile"), "profile");
    assert.equal(resolveAllowedOnboardingView(persisted, "verification"), "profile");
    assert.equal(getDashboardOnboardingRedirect(persisted), "/onboarding?step=profile");

    const patchReq = new NextRequest("http://localhost:3000/api/student/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        onboardingCompleted: true,
        accountStatus: "profile_complete",
      }),
    });
    const patchRes = await patchStudentProfile(patchReq);
    assert.equal(patchRes.status, 200);
    persisted = ServerStore.getStudentProfileById(student.id);
    assert.equal(getDashboardOnboardingRedirect(persisted), null);
    assert.equal(resolveAllowedOnboardingView(persisted, "overview"), "overview");
    assert.equal(persisted?.verificationStatus, "manual_review_requested");
    assert.equal(persisted?.accountAccessStatus, "RESTRICTED");
    const request = new NextRequest("http://localhost:3000/api/student/career-dna", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const check = await requireVerifiedStudent(request);
    assert.equal(check.authorized, false);
    if (!check.authorized) assert.equal(check.errorResponse.status, 403);
    assert.equal((await getCareer(request)).status, 403);
    assert.equal((await getGitHub(request)).status, 403);
    assert.equal((await getSummary(request)).status, 403);
    const application = await applyInternship(request, { params: Promise.resolve({ id: "example" }) });
    assert.equal(application.status, 403);
    const params = Promise.resolve({ verificationId: persisted!.verificationRequest!.verificationId! });
    assert.equal((await approveReview(request, { params })).status, 403);
    const reviewerToken = await signAccessToken({
      userId: "reviewer", email: "reviewer@example.com", role: "PLATFORM_ADMIN", name: "Reviewer",
    });
    const approval = await approveReview(new NextRequest("http://localhost:3000/api/admin/verification", {
      method: "POST", headers: { Authorization: `Bearer ${reviewerToken}` },
    }), { params });
    assert.equal(approval.status, 200);
    assert.equal((await requireVerifiedStudent(request)).authorized, true);
  });

  it("allows profile completion after backend approves verification", async () => {
    const reg = ServerStore.registerUser({
      role: "student",
      name: "Approved Candidate",
      email: `approved.${Date.now()}@gmail.com`,
      password: "password123",
      university: "Stanford University",
    });
    assert.ok("user" in reg);
    const student = reg.user as StudentProfile;

    // Simulate authoritative backend approval
    ServerStore.updateStudentProfile(student.id, {
      verificationStatus: "approved",
    });

    const token = await signAccessToken({
      userId: student.id,
      email: student.email,
      role: "STUDENT",
      name: student.name,
    });

    const patchReq = new NextRequest("http://localhost:3000/api/student/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        onboardingCompleted: true,
        accountStatus: "profile_complete",
        bio: "Verified student bio",
      }),
    });
    const patchRes = await patchStudentProfile(patchReq);
    assert.equal(patchRes.status, 200);
    const body = await patchRes.json();
    assert.equal(body.success, true);
    assert.equal(body.student.onboardingCompleted, true);
    assert.equal(resolveAllowedOnboardingView(body.student, null), "overview");
  });
});

describe("Global Middleware Routing & Role Separation", () => {
  it("never redirects '/' to /onboarding?step=verification for logged-out, student, or recruiter visitors", async () => {
    // 1. Logged out visitor on '/'
    const anonReq = new NextRequest("http://localhost:3000/");
    const anonRes = middleware(anonReq);
    assert.equal(anonRes.headers.get("location"), null);

    // 2. Authenticated STUDENT on '/'
    const studentToken = await signAccessToken({
      userId: "student_unverified_1",
      email: "unverified@gmail.com",
      role: "STUDENT",
      name: "Unverified Student",
    });
    const studentReq = new NextRequest("http://localhost:3000/", {
      headers: { cookie: `commandskill_access_token=${studentToken}` },
    });
    const studentRes = middleware(studentReq);
    assert.equal(studentRes.headers.get("location"), null);

    // 3. Authenticated RECRUITER on '/'
    const recruiterToken = await signAccessToken({
      userId: "rec_1",
      email: "recruiter@stripe.com",
      role: "RECRUITER",
      name: "Recruiter",
    });
    const recruiterReq = new NextRequest("http://localhost:3000/", {
      headers: { cookie: `commandskill_access_token=${recruiterToken}` },
    });
    const recruiterRes = middleware(recruiterReq);
    assert.equal(recruiterRes.headers.get("location"), null);
  });

  it("allows /login, /signup, and /dashboard/recruiter without redirecting to student verification", async () => {
    const loginRes = middleware(new NextRequest("http://localhost:3000/login"));
    assert.equal(loginRes.headers.get("location"), null);

    const signupRes = middleware(new NextRequest("http://localhost:3000/signup"));
    assert.equal(signupRes.headers.get("location"), null);

    const recruiterToken = await signAccessToken({
      userId: "rec_1",
      email: "recruiter@stripe.com",
      role: "RECRUITER",
      name: "Recruiter",
    });
    const recDashReq = new NextRequest("http://localhost:3000/dashboard/recruiter", {
      headers: { cookie: `commandskill_access_token=${recruiterToken}` },
    });
    const recDashRes = middleware(recDashReq);
    assert.equal(recDashRes.headers.get("location"), null);
  });
});

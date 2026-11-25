import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifyAuditSeverity,
  formatAdminDate,
  formatAdminHeaderDate,
  formatAuditActionLabel,
  formatAuditTimestamp,
  getSystemHealthSummary,
  isVerificationOverdue,
  selectPendingVerificationSpotlight,
  selectRecentAuditEvents,
} from "../../components/admin/admin-overview-helpers";
import { WORKSPACE_NAV_CONFIGS } from "../../components/shared/sidebar/nav-config";
import type {
  AdminOverviewMetrics,
  AuditLogEntry,
  VerificationRequest,
} from "@/types";

function makeVerificationRequest(
  overrides: Partial<VerificationRequest> = {}
): VerificationRequest {
  return {
    verificationId: "ver-1",
    studentId: "stu-1",
    status: "Pending",
    verificationMethod: "Payment Receipt",
    submittedAt: "2026-11-11T10:00:00Z",
    riskLevel: "Low",
    priority: "Normal",
    student: {
      avatar: "",
      fullName: "Aarav Sharma",
      email: "aarav@example.edu",
      phone: "9999999999",
      college: "NIAT",
      degree: "B.Tech",
      branch: "CSE",
      year: "3rd Year",
      semester: "5",
      graduationYear: "2027",
      studentId: "NIAT-001",
      collegeEmail: "aarav@niat.edu",
      accountCreatedAt: "2026-10-01T10:00:00Z",
    },
    academicFields: [],
    verificationResult: "Pending Review",
    checklist: [],
    duplicateCandidates: [],
    timeline: [],
    ...overrides,
  };
}

function makeAuditEntry(overrides: Partial<AuditLogEntry> = {}): AuditLogEntry {
  return {
    id: "aud-1",
    timestamp: "2026-11-12T10:16:00Z",
    admin: "Priya Menon",
    action: "Student verification approved",
    ipSessionRef: "10.0.0.1",
    details: "Approved institutional verification after manual receipt check.",
    ...overrides,
  };
}

function makeMetrics(
  overrides: Partial<AdminOverviewMetrics> = {}
): AdminOverviewMetrics {
  return {
    totalStudents: 12,
    pendingVerification: 3,
    verifiedStudents: 8,
    rejectedApplications: 1,
    verificationRate: 88.9,
    avgVerificationTimeHours: 4.5,
    newRegistrationsToday: 2,
    newRegistrationsWeek: 6,
    awaitingInformation: 1,
    suspiciousAttempts: 0,
    totalUsers: 18,
    totalCompanies: 10,
    totalRecruiters: 4,
    activeDrives: 2,
    totalApplications: 14,
    pendingReports: 0,
    totalColleges: 6,
    activeColleges: 5,
    pendingColleges: 1,
    institutionalPlacementRate: 74.2,
    ...overrides,
  };
}

describe("WORKSPACE_NAV_CONFIGS.admin (collapsible governance groups)", () => {
  it("preserves all 5 admin sections with collapsible state keys and full route parity", () => {
    const adminConfig = WORKSPACE_NAV_CONFIGS.admin;
    assert.equal(adminConfig.sections.length, 5);

    assert.deepEqual(
      adminConfig.sections.map((s) => s.label),
      [
        "OPERATIONS & CONTROL",
        "INSTITUTIONAL ECOSYSTEM",
        "RECRUITMENT & TRUST",
        "TRUST & SAFETY",
        "COMPLIANCE & SYSTEM",
      ]
    );

    assert.equal(
      adminConfig.sections.every((s) => s.collapsible === true && Boolean(s.collapseKey)),
      true
    );

    const collapseKeys = new Set(adminConfig.sections.map((s) => s.collapseKey));
    assert.equal(collapseKeys.size, 5);

    const allHrefs = adminConfig.sections.flatMap((s) => s.items.map((i) => i.href));
    for (const requiredHref of [
      "/admin",
      "/admin/users",
      "/admin/companies",
      "/admin/recruiters",
      "/admin/students",
      "/admin/colleges",
      "/admin/college-approvals",
      "/admin/college-analytics",
      "/admin/verification",
      "/admin/internships",
      "/admin/applications",
      "/admin/schedules",
      "/admin/trust-safety",
      "/admin/trust-safety/reports",
      "/admin/audit-logs",
      "/admin/settings",
    ]) {
      assert.equal(allHrefs.includes(requiredHref), true, `Missing admin href ${requiredHref}`);
    }
  });
});

describe("selectPendingVerificationSpotlight & isVerificationOverdue", () => {
  const now = new Date("2026-11-12T12:00:00Z");

  it("excludes resolved (Approved/Rejected) items and prioritizes high risk + overdue items", () => {
    const list = [
      makeVerificationRequest({
        verificationId: "approved-1",
        status: "Approved",
        riskLevel: "High",
      }),
      makeVerificationRequest({
        verificationId: "low-recent",
        status: "Pending",
        riskLevel: "Low",
        submittedAt: "2026-11-12T08:00:00Z",
      }),
      makeVerificationRequest({
        verificationId: "med-overdue",
        status: "Under Review",
        riskLevel: "Medium",
        submittedAt: "2026-11-09T08:00:00Z",
      }),
      makeVerificationRequest({
        verificationId: "high-recent",
        status: "Pending",
        riskLevel: "High",
        submittedAt: "2026-11-12T06:00:00Z",
      }),
      makeVerificationRequest({
        verificationId: "high-overdue",
        status: "Pending",
        riskLevel: "High",
        submittedAt: "2026-11-08T06:00:00Z",
      }),
    ];

    const spotlight = selectPendingVerificationSpotlight(list, now, 5);
    assert.deepEqual(
      spotlight.map((s) => `${s.request.verificationId}:${s.isOverdue}`),
      [
        "high-overdue:true",
        "high-recent:false",
        "med-overdue:true",
        "low-recent:false",
      ]
    );
  });

  it("handles invalid dates gracefully without marking overdue", () => {
    assert.equal(
      isVerificationOverdue({ submittedAt: "Recently", status: "Pending" }, now),
      false
    );
    assert.equal(
      isVerificationOverdue({ submittedAt: "2026-11-01T00:00:00Z", status: "Approved" }, now),
      false
    );
  });
});

describe("classifyAuditSeverity & formatAuditActionLabel", () => {
  it("classifies critical, attention, verified, and info entries accurately", () => {
    assert.deepEqual(
      classifyAuditSeverity(makeAuditEntry({ action: "Account Suspended" })),
      { label: "Critical", tone: "critical" }
    );
    assert.deepEqual(
      classifyAuditSeverity(makeAuditEntry({ action: "Manual review requested" })),
      { label: "Attention", tone: "warning" }
    );
    assert.deepEqual(
      classifyAuditSeverity(makeAuditEntry({ action: "Student verification approved" })),
      { label: "Verified", tone: "positive" }
    );
    assert.deepEqual(
      classifyAuditSeverity(
        makeAuditEntry({
          action: "Settings synced",
          details: "Updated platform email notification cadence.",
        })
      ),
      { label: "Info", tone: "info" }
    );
    assert.deepEqual(
      classifyAuditSeverity(
        makeAuditEntry({
          action: "STUDENT_SUBMITTED_VERIFICATION",
          details: "Automated verification failed for Other_Student_ID.pdf.",
        })
      ),
      { label: "Critical", tone: "critical" }
    );
    assert.deepEqual(
      classifyAuditSeverity(
        makeAuditEntry({
          action: "STUDENT_SUBMITTED_VERIFICATION",
          details: "Student initiated new verification attempt.",
        })
      ),
      { label: "Info", tone: "info" }
    );
    assert.equal(
      formatAuditActionLabel("STUDENT_REQUESTED_MANUAL_REVIEW"),
      "Student Requested Manual Review"
    );
  });
});

describe("getSystemHealthSummary & date formatters", () => {
  it("reports healthy, alert-active, and degraded system states honestly", () => {
    assert.equal(getSystemHealthSummary(makeMetrics(), null).tone, "healthy");
    assert.equal(
      getSystemHealthSummary(makeMetrics({ suspiciousAttempts: 2 }), null).tone,
      "warning"
    );
    assert.equal(getSystemHealthSummary(makeMetrics(), "Network error").tone, "degraded");
  });

  it("formats dates cleanly with fallback for human strings", () => {
    assert.match(formatAdminHeaderDate(new Date("2026-11-12T12:00:00Z")), /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}$/);
    assert.match(formatAdminDate("2026-11-10T10:00:00Z"), /^Nov 10, 2026$/);
    assert.equal(formatAdminDate("Today, 10:16 AM"), "Today, 10:16 AM");
    assert.equal(formatAuditTimestamp("Today, 10:16 AM"), "Today, 10:16 AM");
  });
});

describe("selectRecentAuditEvents", () => {
  it("sorts audit events strictly newest-first and limits preview count without mutating source logs", () => {
    const source = [
      makeAuditEntry({ id: "oldest", timestamp: "2026-11-10T08:00:00Z" }),
      makeAuditEntry({ id: "newest", timestamp: "2026-11-12T11:30:00Z" }),
      makeAuditEntry({ id: "invalid", timestamp: "invalid-date" }),
      makeAuditEntry({ id: "second", timestamp: "2026-11-12T10:00:00Z" }),
      makeAuditEntry({ id: "third", timestamp: "2026-11-11T15:00:00Z" }),
    ];

    const preview = selectRecentAuditEvents(source, 3);
    assert.deepEqual(
      preview.map((e) => e.id),
      ["newest", "second", "third"]
    );
    // Does not mutate caller array
    assert.deepEqual(
      source.map((e) => e.id),
      ["oldest", "newest", "invalid", "second", "third"]
    );
  });
});

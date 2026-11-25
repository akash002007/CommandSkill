import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countApplicationsNeedingReview } from "../use-recruiter-counts";
import {
  buildRecruiterNavGroups,
  expandActiveRecruiterGroup,
  getRecruiterNavCountsFromData,
  isRecruiterLegacyLinkActive,
  resolveActiveRecruiterGroupKey,
} from "../../components/shared/sidebar/recruiter-legacy-nav";
import { WORKSPACE_NAV_CONFIGS } from "../../components/shared/sidebar/nav-config";

describe("countApplicationsNeedingReview", () => {
  it("returns 0 for empty lists or non-pending statuses", () => {
    assert.equal(countApplicationsNeedingReview([]), 0);
    assert.equal(
      countApplicationsNeedingReview([
        { status: "SHORTLISTED" },
        { status: "SELECTED" },
        { status: "REJECTED" },
        { status: "WAITLISTED" },
        { status: null },
      ]),
      0
    );
  });

  it("counts applications requiring review regardless of case or whitespace", () => {
    const count = countApplicationsNeedingReview([
      { status: "SUBMITTED" },
      { status: " eligible " },
      { status: "REQUIRES_MANUAL_REVIEW" },
      { status: "pending" },
      { status: "UNDER_REVIEW" },
      { status: "SHORTLISTED" },
      { status: "REJECTED" },
    ]);
    assert.equal(count, 5);
  });
});

describe("buildRecruiterNavGroups (persistent Overview + 3 collapsible sections)", () => {
  it("keeps Overview permanently visible and marks all 3 sections independently collapsible with accurate badges", () => {
    const counts = getRecruiterNavCountsFromData({
      recruiterInternships: [{ status: "Active" }, { status: "Active" }, { status: "Active" }],
      recruiterApplicants: [
        { status: "Applied" },
        { status: "Under Review" },
        { status: "Applied" },
        { status: "Applied" },
        { status: "Applied" },
      ],
      recruiterStudents: [
        { isShortlisted: true },
        { isShortlisted: true },
        { isShortlisted: true },
        { isShortlisted: true },
        { isShortlisted: false },
      ],
      unreadRecruiterNotificationsCount: 2,
    });
    const groups = buildRecruiterNavGroups("RECRUITER", counts);

    assert.equal(groups.length, 4);
    assert.equal(groups[0].collapsible, undefined);
    assert.deepEqual(
      groups[0].items.map((i) => i.label),
      ["Overview"]
    );

    assert.equal(groups[1].groupLabel, "RECRUITMENT WORKFLOW");
    assert.equal(groups[1].collapsible, true);
    assert.equal(groups[1].collapseKey, "recruitment_workflow");
    assert.deepEqual(
      groups[1].items.map((i) => i.label),
      [
        "Recruitment Drives",
        "Applications",
        "Screening & Eligibility",
        "Selection Pipeline",
        "Assessments",
        "Interviews",
        "Results & Merit",
      ]
    );
    assert.equal(groups[1].items[0].badge, "3 Active");
    assert.equal(groups[1].items[1].badge, "5");
    assert.equal(groups[1].items[4].badge, "Proctored");
    assert.equal(groups[1].items[6].badge, "Published");

    assert.equal(groups[2].groupLabel, "TALENT & SOURCING");
    assert.equal(groups[2].collapsible, true);
    assert.equal(groups[2].collapseKey, "talent_and_sourcing");
    assert.deepEqual(
      groups[2].items.map((i) => i.label),
      ["Talent Discovery", "Internships", "Post Internship", "Shortlisted"]
    );
    assert.equal(groups[2].items[0].badge, "4 Saved");
    assert.equal(groups[2].items[1].badge, "3 Active");
    assert.equal(groups[2].items[2].badge, "New");

    assert.equal(groups[3].groupLabel, "GOVERNANCE & SYSTEM");
    assert.equal(groups[3].collapsible, true);
    assert.equal(groups[3].collapseKey, "governance_and_system");
    assert.deepEqual(
      groups[3].items.map((i) => i.label),
      [
        "Trust & Safety",
        "Analytics",
        "Audit Trail",
        "Company Profile",
        "Notifications",
        "Settings",
      ]
    );
    assert.equal(groups[3].items[4].badge, 2);
  });

  it("gates Post Internship to RECRUITER and COMPANY_ADMIN roles and hides zero counts", () => {
    const restrictedGroups = buildRecruiterNavGroups("STUDENT", {
      activeRecruiterListingsCount: 0,
      pendingApplicantsCount: 0,
      shortlistedStudentsCount: 0,
      unreadRecruiterNotificationsCount: 0,
    });

    assert.deepEqual(
      restrictedGroups[2].items.map((i) => i.label),
      ["Talent Discovery", "Internships", "Shortlisted"]
    );
    assert.equal(restrictedGroups[1].items[0].badge, null);
    assert.equal(restrictedGroups[1].items[1].badge, null);
    assert.equal(restrictedGroups[3].items[4].badge, null);
  });

  it("automatically identifies and expands the section containing the active route without opening other collapsed sections", () => {
    const groups = buildRecruiterNavGroups("RECRUITER", {
      activeRecruiterListingsCount: 1,
      pendingApplicantsCount: 1,
      shortlistedStudentsCount: 1,
      unreadRecruiterNotificationsCount: 0,
    });

    assert.equal(resolveActiveRecruiterGroupKey(groups, "/dashboard/recruiter"), null);
    assert.equal(
      resolveActiveRecruiterGroupKey(groups, "/dashboard/recruiter/drives/drv_01/screening"),
      "recruitment_workflow"
    );
    assert.equal(
      resolveActiveRecruiterGroupKey(groups, "/dashboard/recruiter/students"),
      "talent_and_sourcing"
    );
    assert.equal(
      resolveActiveRecruiterGroupKey(groups, "/dashboard/recruiter/analytics"),
      "governance_and_system"
    );

    const collapsedState = {
      recruitment_workflow: true,
      talent_and_sourcing: true,
      governance_and_system: true,
    };

    const nextForAnalytics = expandActiveRecruiterGroup(
      collapsedState,
      groups,
      "/dashboard/recruiter/analytics"
    );
    assert.deepEqual(nextForAnalytics, {
      recruitment_workflow: true,
      talent_and_sourcing: true,
      governance_and_system: false,
    });

    // Overview should leave collapsed sections untouched and preserve object identity
    const unchangedOnOverview = expandActiveRecruiterGroup(
      collapsedState,
      groups,
      "/dashboard/recruiter"
    );
    assert.equal(unchangedOnOverview, collapsedState);
  });

  it("matches exact Overview route and nested child routes cleanly", () => {
    assert.equal(isRecruiterLegacyLinkActive("/dashboard/recruiter", "/dashboard/recruiter"), true);
    assert.equal(
      isRecruiterLegacyLinkActive("/dashboard/recruiter/drives", "/dashboard/recruiter"),
      false
    );
    assert.equal(
      isRecruiterLegacyLinkActive("/dashboard/recruiter/drives", "/dashboard/recruiter/drives"),
      true
    );
    assert.equal(
      isRecruiterLegacyLinkActive(
        "/dashboard/recruiter/drives/drv_01/screening",
        "/dashboard/recruiter/drives"
      ),
      true
    );
    assert.equal(
      isRecruiterLegacyLinkActive(
        "/dashboard/recruiter/trust-safety",
        "/dashboard/recruiter/analytics"
      ),
      false
    );
  });

  it("provides recruiter UserMenu config compatible with College Dean expandable bottom profile menu", () => {
    const recruiterConfig = WORKSPACE_NAV_CONFIGS.recruiter;
    assert.equal(recruiterConfig.id, "recruiter");
    assert.equal(recruiterConfig.userRoleSubtitle, "University Recruiter");
    assert.deepEqual(
      recruiterConfig.userMenuLinks.map((l) => ({ label: l.label, href: l.href })),
      [
        { label: "Company Profile", href: "/dashboard/recruiter/company" },
        { label: "Settings", href: "/dashboard/recruiter/settings" },
      ]
    );
  });
});

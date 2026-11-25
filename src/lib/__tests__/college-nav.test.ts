import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countPendingCollegeVerifications } from "../use-college-counts";
import { WORKSPACE_NAV_CONFIGS } from "../../components/shared/sidebar/nav-config";
import { isRouteActive } from "../../components/shared/sidebar/SidebarShell";
import type {
  SidebarBadgeContext,
  SidebarNavChildItemConfig,
  SidebarNavItemConfig,
} from "../../components/shared/sidebar/types";

const makeCollegeContext = (pendingCollegeVerificationsCount: number): SidebarBadgeContext => ({
  workspace: "college",
  activeRole: "COLLEGE_ADMIN",
  isStudentVerified: false,
  unreadNotificationsCount: 0,
  activeApplicationsCount: 0,
  pendingRecruiterReviewsCount: 0,
  unreadRecruiterNotificationsCount: 0,
  pendingCollegeVerificationsCount,
});

describe("countPendingCollegeVerifications", () => {
  it("returns 0 for missing, empty, or already-verified student lists", () => {
    assert.equal(countPendingCollegeVerifications(null), 0);
    assert.equal(countPendingCollegeVerifications({}), 0);
    assert.equal(
      countPendingCollegeVerifications({
        students: [
          { verificationStatus: "approved" },
          { verificationStatus: "VERIFIED" },
          { verificationStatus: "rejected" },
          { verificationStatus: null },
        ],
      }),
      0
    );
  });

  it("counts pending and review statuses from real student records or summary fallback", () => {
    assert.equal(
      countPendingCollegeVerifications({
        students: [
          { verificationStatus: "pending" },
          { verificationStatus: " UNDER_REVIEW " },
          { verificationStatus: "MANUAL_REVIEW_REQUESTED" },
          { verificationStatus: "approved" },
        ],
      }),
      3
    );

    assert.equal(
      countPendingCollegeVerifications({
        summary: { pendingCount: 4 },
      }),
      4
    );
  });
});

describe("WORKSPACE_NAV_CONFIGS.college", () => {
  it("contains at most 7 top-level items and 2 section labels with collapsible groups", () => {
    const collegeConfig = WORKSPACE_NAV_CONFIGS.college;
    const labeledSections = collegeConfig.sections.filter((s) => Boolean(s.label));
    const topLevelItems = collegeConfig.sections.flatMap((s) => s.items);

    assert.ok(labeledSections.length <= 2, `Expected <= 2 section labels, got ${labeledSections.length}`);
    assert.ok(topLevelItems.length <= 7, `Expected <= 7 top-level items, got ${topLevelItems.length}`);

    assert.deepEqual(
      topLevelItems.map((i) => i.label),
      [
        "Overview",
        "Placement",
        "Analytics",
        "Reports",
        "Student Verification",
        "Institution",
      ]
    );

    const placement = topLevelItems.find((i) => i.id === "college-placement");
    assert.ok(placement?.collapseKey);
    assert.deepEqual(
      placement?.children?.map((c) => c.label),
      ["Applications", "Interviews", "Selections & Offers", "Assessments"]
    );

    const institution = topLevelItems.find((i) => i.id === "college-institution");
    assert.ok(institution?.collapseKey);
    assert.deepEqual(
      institution?.children?.map((c) => c.label),
      ["College Profile", "Placement Policies"]
    );

    assert.equal(collegeConfig.userRoleSubtitle, "Placement Director");
    assert.deepEqual(
      collegeConfig.userMenuLinks.map((l) => l.label),
      ["College Profile"]
    );
  });

  it("removes static fluff badges and hides Student Verification badge at 0", () => {
    const zeroCtx = makeCollegeContext(0);
    const activeCtx = makeCollegeContext(5);
    const allItems = WORKSPACE_NAV_CONFIGS.college.sections.flatMap((s) => s.items);
    const allChildren = allItems.flatMap((i) => i.children || []);

    for (const item of [...allItems, ...allChildren]) {
      if (item.id === "college-verification") {
        assert.equal(item.badge?.(zeroCtx), null);
        assert.deepEqual(item.badge?.(activeCtx), { value: 5, variant: "emerald" });
      } else {
        assert.equal(item.badge, undefined, `Unexpected badge selector on ${item.label}`);
      }
    }
  });

  it("matches only one active route across all college paths", () => {
    const topLevelWithLinks = WORKSPACE_NAV_CONFIGS.college.sections.flatMap((s) => s.items);
    const leafItems: Array<SidebarNavItemConfig | SidebarNavChildItemConfig> =
      topLevelWithLinks.flatMap<SidebarNavItemConfig | SidebarNavChildItemConfig>((item) =>
        item.children ? item.children : [item]
      );

    for (const testPath of [
      "/college/dashboard",
      "/college/applications",
      "/college/interviews",
      "/college/results",
      "/college/assessments",
      "/college/analytics",
      "/college/recruiters",
      "/college/departments",
      "/college/career-dna",
      "/college/reports",
      "/college/verification",
      "/college/profile",
      "/college/settings",
    ]) {
      const activeLeaves = leafItems.filter((leaf) =>
        isRouteActive(testPath, leaf.href, leaf.exact, leaf.matchPrefixes)
      );
      assert.equal(
        activeLeaves.length,
        1,
        `Expected exactly 1 active item for ${testPath}, got ${activeLeaves.map((a) => a.label).join(", ")}`
      );
    }
  });
});

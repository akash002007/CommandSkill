import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WORKSPACE_NAV_CONFIGS } from "../../components/shared/sidebar/nav-config";
import { isRouteActive } from "../../components/shared/sidebar/SidebarShell";
import {
  getStudentBottomNavDestinations,
  getStudentMoreDrawerGroups,
  isDrawerItemActive,
  isStudentMoreButtonActive,
} from "../../components/shared/sidebar/student-mobile-nav";

describe("WORKSPACE_NAV_CONFIGS.student", () => {
  it("contains the clean 8-item single-level navigation and Student user subtitle", () => {
    const studentConfig = WORKSPACE_NAV_CONFIGS.student;
    const topLevelItems = studentConfig.sections.flatMap((s) => s.items);

    assert.equal(studentConfig.userRoleSubtitle, "Student");
    assert.deepEqual(
      topLevelItems.map((item) => item.label),
      [
        "Dashboard",
        "Career DNA",
        "Skills",
        "Projects",
        "Experience",
        "Opportunities",
        "Assessments",
        "Interviews",
      ]
    );

    assert.ok(
      studentConfig.userMenuLinks.some((l) => l.href === "/dashboard/applications"),
      "Secondary routes such as My Applications remain accessible from UserMenu"
    );
  });

  it("matches exactly one sidebar item across core student routes and profile tabs", () => {
    const items = WORKSPACE_NAV_CONFIGS.student.sections.flatMap((s) => s.items);

    const cases: Array<{ path: string; search?: string; expectedLabel: string }> = [
      { path: "/dashboard", expectedLabel: "Dashboard" },
      { path: "/dashboard/career-dna", expectedLabel: "Career DNA" },
      { path: "/dashboard/skills", expectedLabel: "Skills" },
      { path: "/dashboard/profile", search: "", expectedLabel: "Skills" },
      { path: "/dashboard/profile", search: "?tab=overview", expectedLabel: "Skills" },
      { path: "/dashboard/profile", search: "?tab=projects", expectedLabel: "Projects" },
      { path: "/dashboard/profile", search: "?tab=resume", expectedLabel: "Experience" },
      { path: "/dashboard/documents", expectedLabel: "Experience" },
      { path: "/dashboard/drives", expectedLabel: "Opportunities" },
      { path: "/dashboard/drives/drive-123", expectedLabel: "Opportunities" },
      { path: "/dashboard/internships", expectedLabel: "Opportunities" },
      { path: "/dashboard/assessments", expectedLabel: "Assessments" },
      { path: "/dashboard/interviews", expectedLabel: "Interviews" },
    ];

    for (const testCase of cases) {
      const matched = items.filter((item) =>
        isRouteActive(
          testCase.path,
          item.href,
          item.exact,
          item.matchPrefixes,
          testCase.search
        )
      );
      assert.equal(
        matched.length,
        1,
        `Expected 1 active item for ${testCase.path}${testCase.search || ""}, got ${matched
          .map((m) => m.label)
          .join(", ")}`
      );
      assert.equal(matched[0].label, testCase.expectedLabel);
    }
  });
});

describe("Student mobile bottom navigation + More drawer", () => {
  it("provides the exact 4 primary bottom destinations (+ More button = 5 items)", () => {
    const destinations = getStudentBottomNavDestinations();
    assert.deepEqual(
      destinations.map((d) => ({ label: d.label, href: d.href })),
      [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Career DNA", href: "/dashboard/career-dna" },
        { label: "Opportunities", href: "/dashboard/drives" },
        { label: "Applications", href: "/dashboard/applications" },
      ]
    );
  });

  it("organizes More drawer into Profile, Career, Recruitment, and Account & Others using real routes & badges", () => {
    const groups = getStudentMoreDrawerGroups({
      isStudentVerified: true,
      activeApplicationsCount: 3,
      unreadNotificationsCount: 2,
    });

    assert.deepEqual(
      groups.map((g) => g.title),
      ["Profile", "Career", "Recruitment", "Account & Others"]
    );
    assert.deepEqual(
      groups[0].items.map((i) => i.label),
      ["Student Profile", "Profile Complete"]
    );
    assert.deepEqual(
      groups[1].items.map((i) => i.label),
      ["Skills", "Projects", "Experience"]
    );
    assert.deepEqual(
      groups[2].items.map((i) => i.label),
      ["Assessments", "Interviews", "My Applications", "Results & Merit"]
    );
    assert.deepEqual(
      groups[3].items.map((i) => i.label),
      ["Documents", "Communities", "Connected Accounts", "My Reports", "Notifications"]
    );

    const appsItem = groups[2].items.find((i) => i.label === "My Applications");
    assert.deepEqual(appsItem?.badge, { value: "3 Active", variant: "blue" });

    const notifItem = groups[3].items.find((i) => i.label === "Notifications");
    assert.deepEqual(notifItem?.badge, { value: 2, variant: "rose" });
  });

  it("activates More button for nested drawer routes and highlights only one drawer item", () => {
    assert.equal(isStudentMoreButtonActive("/dashboard"), false);
    assert.equal(isStudentMoreButtonActive("/dashboard/career-dna"), false);
    assert.equal(isStudentMoreButtonActive("/dashboard/drives"), false);
    assert.equal(isStudentMoreButtonActive("/dashboard/internships"), false);
    assert.equal(isStudentMoreButtonActive("/dashboard/applications"), false);

    for (const nestedPath of [
      "/dashboard/skills",
      "/dashboard/profile",
      "/dashboard/assessments",
      "/dashboard/interviews",
      "/dashboard/results",
      "/dashboard/documents",
      "/dashboard/communities",
      "/dashboard/connected-accounts",
      "/dashboard/reports",
      "/dashboard/notifications",
    ]) {
      assert.equal(
        isStudentMoreButtonActive(nestedPath),
        true,
        `Expected More to be highlighted on ${nestedPath}`
      );
    }

    const groups = getStudentMoreDrawerGroups({
      isStudentVerified: true,
      activeApplicationsCount: 0,
      unreadNotificationsCount: 0,
    });
    const flatItems = groups.flatMap((g) => g.items);

    const profileDefaultActive = flatItems.filter((item) =>
      isDrawerItemActive("/dashboard/profile", "", item)
    );
    assert.deepEqual(
      profileDefaultActive.map((i) => i.label),
      ["Student Profile"]
    );

    const skillsActive = flatItems.filter((item) =>
      isDrawerItemActive("/dashboard/profile", "?tab=overview", item)
    );
    assert.deepEqual(
      skillsActive.map((i) => i.label),
      ["Skills"]
    );

    const projectsActive = flatItems.filter((item) =>
      isDrawerItemActive("/dashboard/profile", "?tab=projects", item)
    );
    assert.deepEqual(
      projectsActive.map((i) => i.label),
      ["Projects"]
    );
  });
});


import { Bell, User } from "lucide-react";
import type React from "react";
import { WORKSPACE_NAV_CONFIGS } from "./nav-config";
import { isRouteActive } from "./SidebarShell";
import type { SidebarBadgeContext, SidebarBadgeSpec } from "./types";

export interface StudentMobileBottomItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  matchPrefixes?: string[];
}

export interface StudentMoreDrawerItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  matchPrefixes?: string[];
  badge?: SidebarBadgeSpec | null;
  kind?: "link" | "profile-strength";
  requiresVerification?: boolean;
}

export interface StudentMoreDrawerGroup {
  id: string;
  title: string;
  items: StudentMoreDrawerItem[];
}

const studentConfig = WORKSPACE_NAV_CONFIGS.student;
const studentNavItems = studentConfig.sections.flatMap((s) => s.items);
const studentMenuLinks = studentConfig.userMenuLinks;

function findPrimaryItem(id: string) {
  const found = studentNavItems.find((i) => i.id === id);
  if (!found || !found.href) {
    throw new Error(`Missing student sidebar item "${id}" in WORKSPACE_NAV_CONFIGS.student`);
  }
  return found as typeof found & { href: string };
}

function findMenuLink(id: string) {
  const found = studentMenuLinks.find((l) => l.id === id);
  if (!found) {
    throw new Error(`Missing student userMenuLink "${id}" in WORKSPACE_NAV_CONFIGS.student`);
  }
  return found;
}

/**
 * Canonical 5th-tab "More" routes vs 4 primary bottom-bar routes,
 * derived directly from WORKSPACE_NAV_CONFIGS.student with zero route duplication.
 */
export function getStudentBottomNavDestinations(): StudentMobileBottomItem[] {
  const dashboard = findPrimaryItem("student-dashboard");
  const careerDna = findPrimaryItem("student-career-dna");
  const opportunities = findPrimaryItem("student-opportunities");
  const applications = findMenuLink("student-applications");

  return [
    {
      id: dashboard.id,
      label: dashboard.label,
      href: dashboard.href,
      icon: dashboard.icon,
      exact: dashboard.exact,
      matchPrefixes: dashboard.matchPrefixes,
    },
    {
      id: careerDna.id,
      label: careerDna.label,
      href: careerDna.href,
      icon: careerDna.icon,
      exact: careerDna.exact,
      matchPrefixes: careerDna.matchPrefixes,
    },
    {
      id: opportunities.id,
      label: opportunities.label,
      href: opportunities.href,
      icon: opportunities.icon,
      exact: opportunities.exact,
      matchPrefixes: opportunities.matchPrefixes,
    },
    {
      id: applications.id,
      label: "Applications",
      href: applications.href,
      icon: applications.icon,
    },
  ];
}

export function getStudentMoreDrawerGroups(
  ctx: Pick<
    SidebarBadgeContext,
    "isStudentVerified" | "activeApplicationsCount" | "unreadNotificationsCount"
  >
): StudentMoreDrawerGroup[] {
  const skills = findPrimaryItem("student-skills");
  const projects = findPrimaryItem("student-projects");
  const experience = findPrimaryItem("student-experience");
  const assessments = findPrimaryItem("student-assessments");
  const interviews = findPrimaryItem("student-interviews");

  const applications = findMenuLink("student-applications");
  const results = findMenuLink("student-results");
  const documents = findMenuLink("student-documents");
  const communities = findMenuLink("student-communities");
  const connectedAccounts = findMenuLink("student-connected-accounts");
  const reports = findMenuLink("student-reports");

  return [
    {
      id: "profile",
      title: "Profile",
      items: [
        {
          id: "more-student-profile",
          label: "Student Profile",
          href: "/dashboard/profile",
          icon: User,
          exact: true,
        },
        {
          id: "more-profile-complete",
          label: "Profile Complete",
          href: "/dashboard/profile",
          icon: User,
          kind: "profile-strength",
        },
      ],
    },
    {
      id: "career",
      title: "Career",
      items: [
        {
          id: skills.id,
          label: skills.label,
          href: skills.href,
          icon: skills.icon,
        },
        {
          id: projects.id,
          label: projects.label,
          href: projects.href,
          icon: projects.icon,
        },
        {
          id: experience.id,
          label: experience.label,
          href: experience.href,
          icon: experience.icon,
        },
      ],
    },
    {
      id: "recruitment",
      title: "Recruitment",
      items: [
        {
          id: assessments.id,
          label: assessments.label,
          href: assessments.href,
          icon: assessments.icon,
        },
        {
          id: interviews.id,
          label: interviews.label,
          href: interviews.href,
          icon: interviews.icon,
        },
        {
          id: applications.id,
          label: applications.label,
          href: applications.href,
          icon: applications.icon,
          requiresVerification: true,
          badge: !ctx.isStudentVerified
            ? { value: "Locked", variant: "rose" }
            : ctx.activeApplicationsCount > 0
            ? { value: `${ctx.activeApplicationsCount} Active`, variant: "blue" }
            : null,
        },
        {
          id: results.id,
          label: results.label,
          href: results.href,
          icon: results.icon,
        },
      ],
    },
    {
      id: "account-others",
      title: "Account & Others",
      items: [
        {
          id: documents.id,
          label: documents.label,
          href: documents.href,
          icon: documents.icon,
          badge: {
            value: ctx.isStudentVerified ? "Verified" : "Allowed",
            variant: "emerald",
          },
        },
        {
          id: communities.id,
          label: communities.label,
          href: communities.href,
          icon: communities.icon,
        },
        {
          id: connectedAccounts.id,
          label: connectedAccounts.label,
          href: connectedAccounts.href,
          icon: connectedAccounts.icon,
          requiresVerification: true,
          badge: !ctx.isStudentVerified ? { value: "Locked", variant: "rose" } : null,
        },
        {
          id: reports.id,
          label: reports.label,
          href: reports.href,
          icon: reports.icon,
        },
        {
          id: "student-notifications",
          label: "Notifications",
          href: "/dashboard/notifications",
          icon: Bell,
          badge:
            ctx.unreadNotificationsCount > 0
              ? { value: ctx.unreadNotificationsCount, variant: "rose" }
              : null,
        },
      ],
    },
  ];
}

export function isDrawerItemActive(
  pathname: string,
  currentSearch: string,
  item: StudentMoreDrawerItem
): boolean {
  if (item.kind === "profile-strength") return false;
  if (item.id === "more-student-profile") {
    const params = new URLSearchParams(currentSearch || "");
    const tab = params.get("tab");
    return pathname === "/dashboard/profile" && (!tab || !["overview", "projects", "resume"].includes(tab));
  }
  if (item.id === "student-skills") {
    if (pathname === "/dashboard/skills" || pathname.startsWith("/dashboard/skills/")) return true;
    if (pathname === "/dashboard/profile") {
      const params = new URLSearchParams(currentSearch || "");
      return params.get("tab") === "overview";
    }
  }
  return isRouteActive(pathname, item.href, item.exact, item.matchPrefixes, currentSearch);
}

export function isStudentMoreButtonActive(pathname: string, currentSearch = ""): boolean {
  const bottomItems = getStudentBottomNavDestinations();
  const matchesPrimaryBottomTab = bottomItems.some((item) =>
    isRouteActive(pathname, item.href, item.exact, item.matchPrefixes, currentSearch)
  );
  if (matchesPrimaryBottomTab) return false;

  const extraDrawerPaths = [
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
    "/dashboard/calendar",
    "/dashboard/messages",
  ];
  return extraDrawerPaths.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

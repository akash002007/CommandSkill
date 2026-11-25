import type React from "react";
import {
  LayoutDashboard,
  Briefcase,
  GitPullRequest,
  Bell,
  Shield,
  PlusCircle,
  BarChart3,
  Building2,
  Search,
  Bookmark,
  Video,
  Settings,
  FileText,
  UserCheck,
  Layers,
  Award,
} from "lucide-react";
import type { UserRole } from "@/types";

export const RECRUITER_SIDEBAR_COLLAPSE_STORAGE_KEY =
  "commandskill_sidebar_groups_collapsed";

export const RECRUITER_SIDEBAR_SYNC_EVENT =
  "commandskill:recruiter-sidebar-groups-updated";

export interface LegacyRecruiterNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number | null;
  badgeVariant?: "purple" | "emerald" | "blue" | "lavender" | "rose";
}

export interface LegacyRecruiterNavGroup {
  groupLabel?: string;
  collapsible?: boolean;
  collapseKey?: string;
  items: LegacyRecruiterNavItem[];
}

export interface RecruiterLegacyCounts {
  activeRecruiterListingsCount: number;
  pendingApplicantsCount: number;
  shortlistedStudentsCount: number;
  unreadRecruiterNotificationsCount: number;
}

export interface RecruiterNavDataInput {
  recruiterInternships: Array<{ status?: string }>;
  recruiterApplicants: Array<{ status?: string }>;
  recruiterStudents: Array<{ isShortlisted?: boolean }>;
  unreadRecruiterNotificationsCount: number;
}

export function getRecruiterNavCountsFromData({
  recruiterInternships,
  recruiterApplicants,
  recruiterStudents,
  unreadRecruiterNotificationsCount,
}: RecruiterNavDataInput): RecruiterLegacyCounts {
  const pendingApplicantsCount = recruiterApplicants.filter(
    (a) => a.status === "Applied" || a.status === "Under Review"
  ).length;
  const activeRecruiterListingsCount = recruiterInternships.filter(
    (i) => i.status === "Active"
  ).length;
  const shortlistedStudentsCount = recruiterStudents.filter((s) => s.isShortlisted).length;

  return {
    activeRecruiterListingsCount,
    pendingApplicantsCount,
    shortlistedStudentsCount,
    unreadRecruiterNotificationsCount,
  };
}

export function buildRecruiterNavGroups(
  activeRole: UserRole,
  counts: RecruiterLegacyCounts
): LegacyRecruiterNavGroup[] {
  const {
    activeRecruiterListingsCount,
    pendingApplicantsCount,
    shortlistedStudentsCount,
    unreadRecruiterNotificationsCount,
  } = counts;

  return [
    {
      items: [
        { label: "Overview", href: "/dashboard/recruiter", icon: LayoutDashboard },
      ],
    },
    {
      groupLabel: "RECRUITMENT WORKFLOW",
      collapsible: true,
      collapseKey: "recruitment_workflow",
      items: [
        {
          label: "Recruitment Drives",
          href: "/dashboard/recruiter/drives",
          icon: Briefcase,
          badge: activeRecruiterListingsCount > 0 ? `${activeRecruiterListingsCount} Active` : null,
          badgeVariant: "blue",
        },
        {
          label: "Applications",
          href: "/dashboard/recruiter/applications",
          icon: GitPullRequest,
          badge: pendingApplicantsCount > 0 ? `${pendingApplicantsCount}` : null,
          badgeVariant: "emerald",
        },
        {
          label: "Screening & Eligibility",
          href: "/dashboard/recruiter/screening",
          icon: UserCheck,
        },
        {
          label: "Selection Pipeline",
          href: "/dashboard/recruiter/selection",
          icon: Layers,
        },
        {
          label: "Assessments",
          href: "/dashboard/recruiter/assessments",
          icon: FileText,
          badge: "Proctored",
          badgeVariant: "purple",
        },
        {
          label: "Interviews",
          href: "/dashboard/recruiter/interviews",
          icon: Video,
        },
        {
          label: "Results & Merit",
          href: "/dashboard/recruiter/results",
          icon: Award,
          badge: "Published",
          badgeVariant: "purple",
        },
      ],
    },
    {
      groupLabel: "TALENT & SOURCING",
      collapsible: true,
      collapseKey: "talent_and_sourcing",
      items: [
        {
          label: "Talent Discovery",
          href: "/dashboard/recruiter/students",
          icon: Search,
          badge: shortlistedStudentsCount > 0 ? `${shortlistedStudentsCount} Saved` : null,
          badgeVariant: "lavender",
        },
        {
          label: "Internships",
          href: "/dashboard/recruiter/internships",
          icon: Briefcase,
          badge: activeRecruiterListingsCount > 0 ? `${activeRecruiterListingsCount} Active` : null,
          badgeVariant: "blue",
        },
        ...(["RECRUITER", "COMPANY_ADMIN"].includes(activeRole)
          ? [
              {
                label: "Post Internship",
                href: "/dashboard/recruiter/post-internship",
                icon: PlusCircle,
                badge: "New",
                badgeVariant: "purple" as const,
              },
            ]
          : []),
        {
          label: "Shortlisted",
          href: "/dashboard/recruiter/shortlisted",
          icon: Bookmark,
        },
      ],
    },
    {
      groupLabel: "GOVERNANCE & SYSTEM",
      collapsible: true,
      collapseKey: "governance_and_system",
      items: [
        { label: "Trust & Safety", href: "/dashboard/recruiter/trust-safety", icon: Shield },
        { label: "Analytics", href: "/dashboard/recruiter/analytics", icon: BarChart3 },
        { label: "Audit Trail", href: "/dashboard/recruiter/audit-logs", icon: FileText },
        { label: "Company Profile", href: "/dashboard/recruiter/company", icon: Building2 },
        {
          label: "Notifications",
          href: "/dashboard/recruiter/notifications",
          icon: Bell,
          badge:
            unreadRecruiterNotificationsCount > 0 ? unreadRecruiterNotificationsCount : null,
          badgeVariant: "rose",
        },
        { label: "Settings", href: "/dashboard/recruiter/settings", icon: Settings },
      ],
    },
  ];
}

export function isRecruiterLegacyLinkActive(pathname: string, href: string): boolean {
  if (
    href === "/dashboard" ||
    href === "/dashboard/recruiter" ||
    href === "/admin" ||
    href === "/college/dashboard"
  ) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(href + "/");
}

export function resolveActiveRecruiterGroupKey(
  groups: LegacyRecruiterNavGroup[],
  pathname: string
): string | null {
  for (const group of groups) {
    if (!group.collapsible || !group.collapseKey) continue;
    if (group.items.some((item) => isRecruiterLegacyLinkActive(pathname, item.href))) {
      return group.collapseKey;
    }
  }
  return null;
}

export function expandActiveRecruiterGroup(
  collapsedGroups: Record<string, boolean>,
  groups: LegacyRecruiterNavGroup[],
  pathname: string
): Record<string, boolean> {
  const activeKey = resolveActiveRecruiterGroupKey(groups, pathname);
  if (!activeKey || !collapsedGroups[activeKey]) {
    return collapsedGroups;
  }
  return { ...collapsedGroups, [activeKey]: false };
}

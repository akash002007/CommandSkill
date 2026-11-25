import {
  LayoutDashboard,
  Briefcase,
  GitPullRequest,
  User,
  Bell,
  Link2,
  Shield,
  GraduationCap,
  BarChart3,
  Building2,
  Search,
  Video,
  Settings,
  Flag,
  FileText,
  Users,
  Users2,
  Dna,
  Layers,
  Award,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Code2,
  Compass,
  Calendar,
} from "lucide-react";
import type { UserRole } from "@/types";
import type { WorkspaceId, WorkspaceNavConfig } from "./types";

export const WORKSPACE_NAV_CONFIGS: Record<WorkspaceId, WorkspaceNavConfig> = {
  student: {
    id: "student",
    brandHref: "/dashboard",
    brandBadge: "STUDENT",
    userRoleSubtitle: "Student",
    userMenuLinks: [
      {
        id: "student-applications",
        label: "My Applications",
        href: "/dashboard/applications",
        icon: GitPullRequest,
      },
      {
        id: "student-results",
        label: "Results & Merit",
        href: "/dashboard/results",
        icon: Award,
      },
      {
        id: "student-documents",
        label: "Documents",
        href: "/dashboard/documents",
        icon: FileCheck,
      },
      {
        id: "student-communities",
        label: "Communities",
        href: "/dashboard/communities",
        icon: Users2,
      },
      {
        id: "student-connected-accounts",
        label: "Connected Accounts",
        href: "/dashboard/connected-accounts",
        icon: Link2,
      },
      {
        id: "student-reports",
        label: "My Reports",
        href: "/dashboard/reports",
        icon: Flag,
      },
    ],
    sections: [
      {
        id: "student-primary",
        items: [
          {
            id: "student-dashboard",
            label: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            id: "student-career-dna",
            label: "Career DNA",
            href: "/dashboard/career-dna",
            icon: Dna,
          },
          {
            id: "student-skills",
            label: "Skills",
            href: "/dashboard/skills",
            icon: Code2,
            matchPrefixes: ["/dashboard/skills", "/dashboard/profile?tab=overview", "/dashboard/profile?tab=skills"],
          },
          {
            id: "student-projects",
            label: "Projects",
            href: "/dashboard/profile?tab=projects",
            icon: Layers,
          },
          {
            id: "student-experience",
            label: "Experience",
            href: "/dashboard/profile?tab=resume",
            icon: Briefcase,
            matchPrefixes: ["/dashboard/documents"],
          },
          {
            id: "student-opportunities",
            label: "Opportunities",
            href: "/dashboard/drives",
            icon: Compass,
            matchPrefixes: ["/dashboard/drives", "/dashboard/internships"],
          },
          {
            id: "student-assessments",
            label: "Assessments",
            href: "/dashboard/assessments",
            icon: FileText,
          },
          {
            id: "student-interviews",
            label: "Interviews",
            href: "/dashboard/interviews",
            icon: Calendar,
          },
        ],
      },
    ],
  },

  recruiter: {
    id: "recruiter",
    brandHref: "/dashboard/recruiter",
    brandBadge: "RECRUITER",
    userRoleSubtitle: "University Recruiter",
    userMenuLinks: [
      {
        id: "recruiter-company-profile",
        label: "Company Profile",
        href: "/dashboard/recruiter/company",
        icon: Building2,
      },
      {
        id: "recruiter-settings",
        label: "Settings",
        href: "/dashboard/recruiter/settings",
        icon: Settings,
      },
    ],
    sections: [
      {
        id: "recruiter-primary",
        items: [
          {
            id: "recruiter-overview",
            label: "Overview",
            href: "/dashboard/recruiter",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            id: "recruiter-drives",
            label: "Recruitment Drives",
            href: "/dashboard/recruiter/drives",
            icon: Briefcase,
          },
          {
            id: "recruiter-applications",
            label: "Applications",
            href: "/dashboard/recruiter/applications",
            icon: GitPullRequest,
            badge: (ctx) =>
              ctx.pendingRecruiterReviewsCount > 0
                ? { value: ctx.pendingRecruiterReviewsCount, variant: "emerald" }
                : null,
          },
          {
            id: "recruiter-talent",
            label: "Talent",
            href: "/dashboard/recruiter/students",
            icon: Search,
            matchPrefixes: [
              "/dashboard/recruiter/students",
              "/dashboard/recruiter/shortlisted",
            ],
          },
          {
            id: "recruiter-internships",
            label: "Internships",
            href: "/dashboard/recruiter/internships",
            icon: Layers,
            matchPrefixes: [
              "/dashboard/recruiter/internships",
              "/dashboard/recruiter/post-internship",
            ],
          },
          {
            id: "recruiter-analytics",
            label: "Analytics",
            href: "/dashboard/recruiter/analytics",
            icon: BarChart3,
          },
          {
            id: "recruiter-governance",
            label: "Governance",
            icon: Shield,
            collapseKey: "recruiter_governance",
            children: [
              {
                id: "recruiter-trust-safety",
                label: "Trust & Safety",
                href: "/dashboard/recruiter/trust-safety",
                icon: Shield,
              },
              {
                id: "recruiter-audit-trail",
                label: "Audit Trail",
                href: "/dashboard/recruiter/audit-logs",
                icon: FileText,
              },
            ],
          },
        ],
      },
    ],
  },

  college: {
    id: "college",
    brandHref: "/college/dashboard",
    brandBadge: "COLLEGE",
    userRoleSubtitle: "Placement Director",
    userMenuLinks: [
      {
        id: "college-profile",
        label: "College Profile",
        href: "/college/profile",
        icon: User,
      },
    ],
    sections: [
      {
        id: "college-placement-portal",
        label: "PLACEMENT PORTAL",
        items: [
          {
            id: "college-overview",
            label: "Overview",
            href: "/college/dashboard",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            id: "college-placement",
            label: "Placement",
            icon: Briefcase,
            collapseKey: "college_placement",
            children: [
              {
                id: "college-applications",
                label: "Applications",
                href: "/college/applications",
                icon: GitPullRequest,
              },
              {
                id: "college-interviews",
                label: "Interviews",
                href: "/college/interviews",
                icon: Video,
              },
              {
                id: "college-results",
                label: "Selections & Offers",
                href: "/college/results",
                icon: Award,
              },
              {
                id: "college-assessments",
                label: "Assessments",
                href: "/college/assessments",
                icon: FileText,
              },
            ],
          },
          {
            id: "college-analytics",
            label: "Analytics",
            href: "/college/analytics",
            icon: BarChart3,
            matchPrefixes: [
              "/college/analytics",
              "/college/recruiters",
              "/college/departments",
              "/college/career-dna",
            ],
          },
          {
            id: "college-reports",
            label: "Reports",
            href: "/college/reports",
            icon: FileCheck,
          },
        ],
      },
      {
        id: "college-institution-ops",
        label: "INSTITUTION",
        items: [
          {
            id: "college-verification",
            label: "Student Verification",
            href: "/college/verification",
            icon: Shield,
            badge: (ctx) =>
              ctx.pendingCollegeVerificationsCount > 0
                ? { value: ctx.pendingCollegeVerificationsCount, variant: "emerald" }
                : null,
          },
          {
            id: "college-institution",
            label: "Institution",
            icon: Building2,
            collapseKey: "college_institution",
            children: [
              {
                id: "college-profile-item",
                label: "College Profile",
                href: "/college/profile",
                icon: User,
              },
              {
                id: "college-policies",
                label: "Placement Policies",
                href: "/college/settings",
                icon: Settings,
              },
            ],
          },
        ],
      },
    ],
  },

  admin: {
    id: "admin",
    brandHref: "/admin",
    brandBadge: "ADMIN",
    userRoleSubtitle: "Trust & Safety Admin",
    userMenuLinks: [
      {
        id: "admin-settings",
        label: "Platform Settings",
        href: "/admin/settings",
        icon: Settings,
      },
    ],
    sections: [
      {
        id: "admin-ops",
        label: "OPERATIONS & CONTROL",
        collapsible: true,
        collapseKey: "admin_ops",
        items: [
          {
            id: "admin-overview",
            label: "Overview",
            href: "/admin",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            id: "admin-users",
            label: "User Management",
            href: "/admin/users",
            icon: Users,
          },
          {
            id: "admin-companies",
            label: "Companies",
            href: "/admin/companies",
            icon: Building2,
          },
          {
            id: "admin-recruiters",
            label: "Recruiters",
            href: "/admin/recruiters",
            icon: Briefcase,
          },
          {
            id: "admin-students",
            label: "Students",
            href: "/admin/students",
            icon: GraduationCap,
          },
        ],
      },
      {
        id: "admin-ecosystem",
        label: "INSTITUTIONAL ECOSYSTEM",
        collapsible: true,
        collapseKey: "admin_ecosystem",
        items: [
          {
            id: "admin-colleges",
            label: "College Management",
            href: "/admin/colleges",
            icon: Building2,
            badge: () => ({ value: "Network", variant: "purple" }),
          },
          {
            id: "admin-college-approvals",
            label: "College Approvals",
            href: "/admin/college-approvals",
            icon: Shield,
            badge: () => ({ value: "Review", variant: "rose" }),
          },
          {
            id: "admin-college-analytics",
            label: "Institutional Analytics",
            href: "/admin/college-analytics",
            icon: BarChart3,
          },
        ],
      },
      {
        id: "admin-recruitment",
        label: "RECRUITMENT & TRUST",
        collapsible: true,
        collapseKey: "admin_recruitment",
        items: [
          {
            id: "admin-verification",
            label: "Verification Queue",
            href: "/admin/verification",
            icon: Shield,
            badge: () => ({ value: "Live", variant: "purple" }),
          },
          {
            id: "admin-drives",
            label: "Recruitment Drives",
            href: "/admin/internships",
            icon: Layers,
          },
          {
            id: "admin-applications",
            label: "Applications",
            href: "/admin/applications",
            icon: GitPullRequest,
          },
          {
            id: "admin-schedules",
            label: "Interviews & Schedules",
            href: "/admin/schedules",
            icon: Video,
            badge: () => ({ value: "Ops", variant: "purple" }),
          },
        ],
      },
      {
        id: "admin-trust-safety",
        label: "TRUST & SAFETY",
        collapsible: true,
        collapseKey: "admin_trust_safety",
        items: [
          {
            id: "admin-ts-overview",
            label: "Overview",
            href: "/admin/trust-safety",
            icon: Shield,
            exact: true,
          },
          {
            id: "admin-ts-reports",
            label: "Reports Queue",
            href: "/admin/trust-safety/reports",
            icon: Flag,
            badge: () => ({ value: "Queue", variant: "rose" }),
          },
          {
            id: "admin-ts-investigations",
            label: "Investigations",
            href: "/admin/trust-safety/investigations",
            icon: Search,
          },
          {
            id: "admin-ts-restricted",
            label: "Restricted Entities",
            href: "/admin/trust-safety/restricted",
            icon: AlertTriangle,
          },
          {
            id: "admin-ts-enforcement",
            label: "Enforcement",
            href: "/admin/trust-safety/enforcement",
            icon: CheckCircle2,
          },
          {
            id: "admin-ts-audit-logs",
            label: "T&S Audit Logs",
            href: "/admin/trust-safety/audit-logs",
            icon: FileText,
          },
        ],
      },
      {
        id: "admin-compliance",
        label: "COMPLIANCE & SYSTEM",
        collapsible: true,
        collapseKey: "admin_compliance",
        items: [
          {
            id: "admin-audit-logs",
            label: "System Audit Logs",
            href: "/admin/audit-logs",
            icon: FileText,
          },
          {
            id: "admin-platform-settings",
            label: "Platform Settings",
            href: "/admin/settings",
            icon: Settings,
          },
        ],
      },
    ],
  },
};

export function resolveWorkspaceId(activeRole: UserRole, pathname: string): WorkspaceId {
  const normalized = (activeRole || "STUDENT").toUpperCase();
  if (
    ["COLLEGE_ADMIN", "COLLEGE_PLACEMENT_OFFICER"].includes(normalized) ||
    pathname.startsWith("/college") ||
    pathname.startsWith("/dashboard/college")
  ) {
    return "college";
  }
  if (["ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN", "VERIFICATION_OFFICER"].includes(normalized)) {
    return "admin";
  }
  if (["RECRUITER", "COMPANY_ADMIN"].includes(normalized) || pathname.startsWith("/dashboard/recruiter")) {
    return "recruiter";
  }
  return "student";
}


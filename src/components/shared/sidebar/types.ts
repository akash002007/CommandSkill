import type React from "react";
import type { UserRole } from "@/types";

export type WorkspaceId = "student" | "recruiter" | "college" | "admin";

export type SidebarBadgeVariant = "purple" | "emerald" | "blue" | "lavender" | "rose";

export interface SidebarBadgeSpec {
  value: string | number;
  variant?: SidebarBadgeVariant;
}

export interface SidebarBadgeContext {
  workspace: WorkspaceId;
  activeRole: UserRole;
  isStudentVerified: boolean;
  // Student metrics
  unreadNotificationsCount: number;
  activeApplicationsCount: number;
  // Recruiter metrics (real data/hooks)
  pendingRecruiterReviewsCount: number;
  unreadRecruiterNotificationsCount: number;
  // College metrics (real data/hooks)
  pendingCollegeVerificationsCount: number;
}

export type SidebarBadgeSelector = (ctx: SidebarBadgeContext) => SidebarBadgeSpec | null;

export interface SidebarNavChildItemConfig {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: SidebarBadgeSelector;
  exact?: boolean;
  matchPrefixes?: string[];
  roles?: UserRole[];
}

export interface SidebarNavItemConfig {
  id: string;
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: SidebarBadgeSelector;
  exact?: boolean;
  matchPrefixes?: string[];
  roles?: UserRole[];
  /** Collapsible group with nested child routes */
  collapseKey?: string;
  children?: SidebarNavChildItemConfig[];
}

export interface SidebarNavSectionConfig {
  id: string;
  label?: string;
  collapsible?: boolean;
  collapseKey?: string;
  items: SidebarNavItemConfig[];
}

export interface UserMenuLinkItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface WorkspaceNavConfig {
  id: WorkspaceId;
  brandHref: string;
  brandBadge: string;
  userRoleSubtitle: string;
  sections: SidebarNavSectionConfig[];
  userMenuLinks: UserMenuLinkItem[];
}

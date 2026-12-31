"use client";

import React, { useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useSidebar } from "@/context/SidebarContext";
import { canAccessStudentFeatures } from "@/lib/student-access-policy";
import { useCollegeActionCounts } from "@/lib/use-college-counts";
import { UserRole } from "@/types";
import { RecruiterLegacySidebar } from "./sidebar/RecruiterLegacySidebar";
import { SidebarShell } from "./sidebar/SidebarShell";
import { WORKSPACE_NAV_CONFIGS, resolveWorkspaceId } from "./sidebar/nav-config";
import type { SidebarBadgeContext, WorkspaceId } from "./sidebar/types";

export interface CommandSkillSidebarProps {
  role?: UserRole;
  className?: string;
  isMobileDrawerOpen?: boolean;
  onCloseMobileDrawer?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface ModernWorkspaceSidebarProps {
  workspaceId: Exclude<WorkspaceId, "recruiter">;
  activeRole: UserRole;
  className?: string;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

function ModernWorkspaceSidebar({
  workspaceId,
  activeRole,
  className,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  isCollapsed,
  onToggleCollapse,
  onSwitchRole,
  onLogout,
}: ModernWorkspaceSidebarProps) {
  const { user } = useAuth();
  const config = WORKSPACE_NAV_CONFIGS[workspaceId];

  const {
    unreadNotificationsCount,
    applications,
    unreadRecruiterNotificationsCount,
  } = useData();

  const { pendingVerificationsCount } = useCollegeActionCounts(workspaceId === "college");

  const hasFeatureAccess = canAccessStudentFeatures(user);

  const activeApplicationsCount = useMemo(
    () =>
      applications.filter(
        (a) => a.status !== "Rejected" && a.status !== "Selected"
      ).length,
    [applications]
  );

  const badgeContext: SidebarBadgeContext = useMemo(
    () => ({
      workspace: workspaceId,
      activeRole,
      isStudentVerified: hasFeatureAccess,
      unreadNotificationsCount,
      activeApplicationsCount,
      pendingRecruiterReviewsCount: 0,
      unreadRecruiterNotificationsCount,
      pendingCollegeVerificationsCount: pendingVerificationsCount,
    }),
    [
      workspaceId,
      activeRole,
      hasFeatureAccess,
      unreadNotificationsCount,
      activeApplicationsCount,
      unreadRecruiterNotificationsCount,
      pendingVerificationsCount,
    ]
  );

  return (
    <SidebarShell
      config={config}
      badgeContext={badgeContext}
      isCollapsed={isCollapsed}
      onToggleCollapse={onToggleCollapse}
      isMobileDrawerOpen={isMobileDrawerOpen}
      onCloseMobileDrawer={onCloseMobileDrawer}
      onSwitchRole={onSwitchRole}
      onLogout={onLogout}
      className={className}
    />
  );
}

export function CommandSkillSidebar({
  role: overrideRole,
  className,
  isMobileDrawerOpen: propIsMobileDrawerOpen,
  onCloseMobileDrawer: propOnCloseMobileDrawer,
  isCollapsed: propIsCollapsed,
  onToggleCollapse: propOnToggleCollapse,
}: CommandSkillSidebarProps) {
  const pathname = usePathname();
  const { role: authRole, logout, switchRole } = useAuth();
  const sidebarCtx = useSidebar();

  const isCollapsed =
    propIsCollapsed !== undefined ? propIsCollapsed : sidebarCtx.isSidebarCollapsed;
  const toggleCollapse = propOnToggleCollapse || sidebarCtx.toggleSidebarCollapse;
  const isMobileDrawerOpen =
    propIsMobileDrawerOpen !== undefined
      ? propIsMobileDrawerOpen
      : sidebarCtx.isMobileDrawerOpen;
  const onCloseMobileDrawer = propOnCloseMobileDrawer || sidebarCtx.closeMobileDrawer;

  const rawRole = (overrideRole || authRole || "STUDENT").toUpperCase();
  const activeRole: UserRole = (rawRole === "ADMIN" ? "PLATFORM_ADMIN" : rawRole) as UserRole;
  const workspaceId = resolveWorkspaceId(activeRole, pathname);

  const handleLogout = useCallback(() => {
    logout();
    window.location.href = "/login";
  }, [logout]);

  const handleRoleSwitch = useCallback(async () => {
    let nextRole: UserRole = "STUDENT";
    if (workspaceId === "student") nextRole = "RECRUITER";
    else if (workspaceId === "recruiter") nextRole = "COLLEGE_ADMIN";
    else if (workspaceId === "college") nextRole = "PLATFORM_ADMIN";
    else nextRole = "STUDENT";

    const res = await switchRole(nextRole);
    if (res?.redirectUrl) {
      window.location.href = res.redirectUrl;
    } else {
      const fallback =
        nextRole === "PLATFORM_ADMIN"
          ? "/admin"
          : nextRole === "COLLEGE_ADMIN"
          ? "/college/dashboard"
          : nextRole === "RECRUITER"
          ? "/dashboard/recruiter"
          : "/dashboard";
      window.location.href = fallback;
    }
  }, [workspaceId, switchRole]);

  if (workspaceId === "recruiter") {
    return (
      <RecruiterLegacySidebar
        activeRole={activeRole}
        className={className}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
        isMobileDrawerOpen={isMobileDrawerOpen}
        onCloseMobileDrawer={onCloseMobileDrawer}
        onSwitchRole={handleRoleSwitch}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <ModernWorkspaceSidebar
      workspaceId={workspaceId}
      activeRole={activeRole}
      className={className}
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
      isMobileDrawerOpen={isMobileDrawerOpen}
      onCloseMobileDrawer={onCloseMobileDrawer}
      onSwitchRole={handleRoleSwitch}
      onLogout={handleLogout}
    />
  );
}

// Re-export as Sidebar for complete backward compatibility with all imports
export const Sidebar = CommandSkillSidebar;
export { SidebarShell } from "./sidebar/SidebarShell";
export { UserMenu } from "./sidebar/UserMenu";
export { WORKSPACE_NAV_CONFIGS, resolveWorkspaceId } from "./sidebar/nav-config";
export { RecruiterLegacySidebar } from "./sidebar/RecruiterLegacySidebar";

"use client";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { CommandSkillSidebar } from "@/components/shared/CommandSkillSidebar";
import { TopHeader } from "@/components/dashboard/TopHeader";
import { MobileNav } from "@/components/dashboard/MobileNav";
import { AtmosphericBackground } from "@/components/ui/AtmosphericBackground";

import { QuickActionsProvider, useQuickActionsOptional } from "@/context/QuickActionsContext";

const QuickActionsFab = dynamic(
  () => import("@/components/dashboard/QuickActionsFab").then((m) => m.QuickActionsFab),
  { ssr: false }
);
const QuickActionsModals = dynamic(
  () => import("@/components/dashboard/QuickActionsFab").then((m) => m.QuickActionsModals),
  { ssr: false }
);
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/context/SidebarContext";

export interface DashboardShellProps {
  children: React.ReactNode;
  role?: UserRole;
  title?: string;
  subtitle?: string;
  banner?: React.ReactNode;
  contentClassName?: string;
  showMobileNav?: boolean;
  showFab?: boolean;
}

function DashboardShellModalsBridge() {
  const ctx = useQuickActionsOptional();
  if (!ctx?.activeModal) return null;
  return <QuickActionsModals />;
}

export function DashboardShell({
  children,
  role,
  title,
  subtitle,
  banner,
  contentClassName,
  showMobileNav = true,
  showFab = true,
}: DashboardShellProps) {
  const pathname = usePathname();
  const {
    isSidebarCollapsed,
    isMobileDrawerOpen,
    openMobileDrawer,
    closeMobileDrawer,
  } = useSidebar();

  const isCommunities = pathname === "/dashboard/communities";
  const isMessages = pathname.includes("/messages");
  const isStudentDashboardHome = pathname === "/dashboard";
  const isRecruiterDashboardHome = pathname === "/dashboard/recruiter";
  const isAdminDashboardHome = pathname === "/admin";
  const hideDesktopFab = isStudentDashboardHome || isRecruiterDashboardHome;
  const useCleanDarkSurface =
    isStudentDashboardHome || isRecruiterDashboardHome || isAdminDashboardHome;

  return (
    <QuickActionsProvider>
      <div
        data-sidebar={isSidebarCollapsed ? "collapsed" : "expanded"}
        className={cn(
          "min-h-screen text-foreground antialiased flex flex-col lg:grid transition-[grid-template-columns] duration-200 ease-in-out",
          useCleanDarkSurface
            ? "bg-background dark:bg-[#080b12]"
            : "bg-background dark:bg-[#090a0f] md:dark:bg-background",
          isSidebarCollapsed
            ? "lg:grid-cols-[72px_minmax(0,1fr)]"
            : "lg:grid-cols-[280px_minmax(0,1fr)]"
        )}
      >
        {/* Desktop Sticky Sidebar & Mobile Navigation Drawer */}
        <CommandSkillSidebar
          role={role}
          isMobileDrawerOpen={isMobileDrawerOpen}
          onCloseMobileDrawer={closeMobileDrawer}
        />

        {/* Main Workspace Area (No overflow-x-clip to preserve position: sticky) */}
        <div
          className={cn(
            "flex-1 flex flex-col min-w-0 relative",
            showMobileNav && !isMessages && "pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-0"
          )}
        >
          {/* Global Dashboard Atmospheric Background Layer (hidden on Student Dashboard home for clean dark navy surface) */}
          <AtmosphericBackground
            variant="dashboard"
            showPattern={true}
            showNetwork={true}
            className={cn(
              "absolute inset-0 h-full -z-10",
              useCleanDarkSurface && "hidden"
            )}
          />

          {/* Topbar Navigation (Sticky inside main column, omitted on Communities page for top-0 Communities header) */}
          {!isCommunities && (
            <TopHeader
              onOpenMobileDrawer={openMobileDrawer}
              role={role}
              title={title}
              subtitle={subtitle}
            />
          )}

          {/* Page Content Container */}
          <main
            className={cn(
              "flex-1 min-w-0",
              isCommunities
                ? "w-full"
                : "p-3.5 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-5 sm:space-y-6",
              showFab && !isCommunities && !isMessages && !hideDesktopFab && "lg:pb-24",
              contentClassName
            )}
          >
            {!isCommunities && banner}
            {children}
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        {showMobileNav && <MobileNav role={role} />}

        {/* Desktop Global Quick Actions FAB + On-demand Modals */}
        {showFab && !hideDesktopFab && <QuickActionsFab />}
        <DashboardShellModalsBridge />
      </div>
    </QuickActionsProvider>
  );
}


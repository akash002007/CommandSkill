"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useData } from "@/context/DataContext";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";
import {
  buildRecruiterNavGroups,
  getRecruiterNavCountsFromData,
  isRecruiterLegacyLinkActive,
} from "./recruiter-legacy-nav";
import { useRecruiterCollapsedGroups } from "./use-recruiter-collapsed-groups";
import { WORKSPACE_NAV_CONFIGS } from "./nav-config";
import { UserMenu } from "./UserMenu";

export interface RecruiterLegacySidebarProps {
  activeRole: UserRole;
  className?: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

export function RecruiterLegacySidebar({
  activeRole,
  className,
  isCollapsed,
  onToggleCollapse,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  onSwitchRole,
  onLogout,
}: RecruiterLegacySidebarProps) {
  const pathname = usePathname();
  const {
    recruiterInternships,
    recruiterApplicants,
    unreadRecruiterNotificationsCount,
    recruiterStudents,
  } = useData();

  const navGroups = useMemo(() => {
    const counts = getRecruiterNavCountsFromData({
      recruiterInternships,
      recruiterApplicants,
      recruiterStudents,
      unreadRecruiterNotificationsCount,
    });
    return buildRecruiterNavGroups(activeRole, counts);
  }, [
    activeRole,
    recruiterInternships,
    recruiterApplicants,
    recruiterStudents,
    unreadRecruiterNotificationsCount,
  ]);

  const { collapsedGroups, toggleGroupCollapse } = useRecruiterCollapsedGroups(
    navGroups,
    pathname
  );

  const brandHref = "/dashboard/recruiter";

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between min-h-0">
      {/* Top Section: Brand Header & Collapse Toggle */}
      <div>
        <div
          className={cn(
            "h-16 px-4 flex items-center bg-card border-b border-border/80 transition-all",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link href={brandHref} className="flex items-center gap-2.5 min-w-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 to-blue-800 to-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0 group-hover:scale-105 transition-transform">
              <span className="font-black text-sm tracking-tight text-white select-none">CS</span>
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-base font-extrabold tracking-tight text-foreground">
                  CommandSkill
                </span>
                <span className="px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[10px] uppercase tracking-wider mt-0.5 w-max">
                  RECRUITER
                </span>
              </div>
            )}
          </Link>

          {!isCollapsed && (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors hidden lg:flex"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed Expand Trigger Button */}
        {isCollapsed && (
          <div className="hidden lg:flex justify-center pt-2">
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Middle Section: Scrollable Navigation Groups */}
      <nav
        aria-label="Recruiter sidebar navigation"
        className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
      >
        {navGroups.map((group, gIdx) => {
          const isCollapsible = Boolean(group.collapsible && group.collapseKey);
          const isGroupCollapsed = Boolean(
            isCollapsible && group.collapseKey && collapsedGroups[group.collapseKey]
          );
          const isGroupVisible = isCollapsed || !isGroupCollapsed;
          const sectionListId = `recruiter-sidebar-group-${group.collapseKey || gIdx}`;

          return (
            <div key={group.collapseKey || `group-${gIdx}`} className="space-y-1">
              {!isCollapsed &&
                group.groupLabel &&
                (isCollapsible && group.collapseKey ? (
                  <button
                    type="button"
                    aria-expanded={!isGroupCollapsed}
                    aria-controls={sectionListId}
                    data-testid={`recruiter-section-toggle-${group.collapseKey}`}
                    onClick={() => toggleGroupCollapse(group.collapseKey!)}
                    className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70 hover:text-foreground px-3 pt-1 pb-0.5 transition-colors cursor-pointer group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    title={
                      isGroupCollapsed
                        ? `Expand ${group.groupLabel}`
                        : `Collapse ${group.groupLabel}`
                    }
                  >
                    <span>{group.groupLabel}</span>
                    <ChevronRight
                      className={cn(
                        "w-3.5 h-3.5 text-muted-foreground/60 transition-transform duration-200",
                        !isGroupCollapsed ? "rotate-90" : "rotate-0"
                      )}
                    />
                  </button>
                ) : (
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70 px-3 pt-1 pb-0.5">
                    {group.groupLabel}
                  </p>
                ))}

              {/* Smooth Height Transition for Section Items */}
              <div
                id={sectionListId}
                aria-hidden={!isGroupVisible}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                  isGroupVisible
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0 pointer-events-none"
                )}
              >
                <div className="overflow-hidden min-h-0">
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isRecruiterLegacyLinkActive(pathname, item.href);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          tabIndex={isGroupVisible ? undefined : -1}
                          aria-current={active ? "page" : undefined}
                          onClick={() => {
                            if (onCloseMobileDrawer) onCloseMobileDrawer();
                          }}
                          title={isCollapsed ? item.label : undefined}
                          className={cn(
                            "flex items-center gap-3 px-3 h-10 rounded-xl text-xs font-semibold transition-all group relative",
                            active
                              ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-500/25 font-bold dark:bg-foreground dark:text-background dark:shadow-none"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                          )}
                        >
                          <Icon
                            className={cn(
                              "w-4 h-4 shrink-0 transition-transform group-hover:scale-110",
                              active
                                ? "text-white dark:text-background"
                                : "text-muted-foreground group-hover:text-foreground"
                            )}
                          />

                          {!isCollapsed && (
                            <>
                              <span className="truncate flex-1">{item.label}</span>
                              {item.badge !== undefined && item.badge !== null && (
                                <Badge
                                  variant={item.badgeVariant || "purple"}
                                  size="sm"
                                  className={cn(
                                    "text-[10px] px-1.5 py-0 h-4 font-bold shrink-0",
                                    active &&
                                      "bg-white/20 text-white border-transparent dark:bg-background dark:text-foreground"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                            </>
                          )}

                          {/* Collapsed Badge Dot Indicator */}
                          {isCollapsed && item.badge !== undefined && item.badge !== null && (
                            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-purple-600" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Section: Shared Expandable Profile & Settings Menu (matches College Dean Sidebar) */}
      <UserMenu
        config={WORKSPACE_NAV_CONFIGS.recruiter}
        isCollapsed={isCollapsed}
        onNavigate={onCloseMobileDrawer}
        onSwitchRole={onSwitchRole}
        onLogout={onLogout}
      />
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden lg:block h-screen h-[100dvh] sticky top-0 border-r border-border/80 bg-card/95 backdrop-blur-md z-40 transition-all duration-200 shrink-0",
          isCollapsed ? "w-[72px]" : "w-[280px]",
          className
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileDrawer}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full bg-card/95 backdrop-blur-md border-r border-border shadow-2xl z-10 animate-slide-right">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

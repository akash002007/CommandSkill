"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  Send,
  GitPullRequest,
  User,
  MoreHorizontal,
  Users2,
  Bell,
  Link2,
  LogOut,
  X,
  Layers,
  Search,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useRecruiterActionCounts } from "@/lib/use-recruiter-counts";
import { resolveWorkspaceId } from "@/components/shared/sidebar/nav-config";
import {
  buildRecruiterNavGroups,
  getRecruiterNavCountsFromData,
  isRecruiterLegacyLinkActive,
} from "@/components/shared/sidebar/recruiter-legacy-nav";
import { useRecruiterCollapsedGroups } from "@/components/shared/sidebar/use-recruiter-collapsed-groups";
import { StudentMobileNav } from "@/components/dashboard/student-mobile/StudentMobileNav";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

export function MobileNav({ role: overrideRole }: { role?: UserRole } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, role: authRole } = useAuth();
  const effectiveRole = (overrideRole || authRole || "STUDENT") as UserRole;
  const workspaceId = resolveWorkspaceId(effectiveRole, pathname);
  const isRecruiter = workspaceId === "recruiter";

  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    setIsMobileViewport(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const {
    unreadNotificationsCount,
    conversations,
    recruiterConversations,
    unreadRecruiterNotificationsCount,
    recruiterInternships,
    recruiterApplicants,
    recruiterStudents,
  } = useData();
  const { pendingReviewCount } = useRecruiterActionCounts(isRecruiter && isMobileViewport);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const recruiterNavGroups = useMemo(() => {
    if (!isRecruiter) return [];
    const counts = getRecruiterNavCountsFromData({
      recruiterInternships,
      recruiterApplicants,
      recruiterStudents,
      unreadRecruiterNotificationsCount,
    });
    return buildRecruiterNavGroups(effectiveRole, counts);
  }, [
    isRecruiter,
    effectiveRole,
    recruiterInternships,
    recruiterApplicants,
    recruiterStudents,
    unreadRecruiterNotificationsCount,
  ]);

  const {
    collapsedGroups: recruiterCollapsedGroups,
    toggleGroupCollapse: toggleRecruiterGroupCollapse,
  } = useRecruiterCollapsedGroups(recruiterNavGroups, pathname, isRecruiter);

  const unreadMessagesCount = conversations.filter((c) => c.lastMessage.isUnread).length;
  const unreadRecruiterMessages = recruiterConversations.filter(
    (c) => c.lastMessage.isUnread
  ).length;

  const studentPrimaryTabs = [
    {
      label: "Home",
      shortLabel: "Home",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Internships",
      shortLabel: "Jobs",
      href: "/dashboard/internships",
      icon: Briefcase,
    },
    {
      label: "Messages",
      shortLabel: "Chats",
      href: "/dashboard/messages",
      icon: Send,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    {
      label: "Applications",
      shortLabel: "Applied",
      href: "/dashboard/applications",
      icon: GitPullRequest,
    },
    {
      label: "Profile",
      shortLabel: "Profile",
      href: "/dashboard/profile",
      icon: User,
    },
  ];

  const recruiterPrimaryTabs = [
    {
      label: "Overview",
      shortLabel: "Home",
      href: "/dashboard/recruiter",
      icon: LayoutDashboard,
    },
    {
      label: "Drives",
      shortLabel: "Drives",
      href: "/dashboard/recruiter/drives",
      icon: Briefcase,
    },
    {
      label: "Applications",
      shortLabel: "Apps",
      href: "/dashboard/recruiter/applications",
      icon: GitPullRequest,
      badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
    },
    {
      label: "Talent",
      shortLabel: "Talent",
      href: "/dashboard/recruiter/students",
      icon: Search,
    },
    {
      label: "Internships",
      shortLabel: "Roles",
      href: "/dashboard/recruiter/internships",
      icon: Layers,
    },
  ];

  const primaryTabs = isRecruiter ? recruiterPrimaryTabs : studentPrimaryTabs;

  if (workspaceId === "student") {
    return <StudentMobileNav />;
  }

  return (
    <>
      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border px-1 sm:px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-2xl"
      >
        {primaryTabs.map((tab) => {
          const isActive =
            tab.href === "/dashboard"
              ? pathname === "/dashboard"
              : tab.href === "/dashboard/recruiter"
              ? pathname === "/dashboard/recruiter"
              : pathname.startsWith(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center min-h-[44px] py-1 px-0.5 sm:px-1 rounded-xl text-[10px] sm:text-[11px] font-medium transition-colors flex-1 min-w-0",
                isActive
                  ? "text-blue-600 dark:text-blue-400 font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <Icon className="w-5 h-5 mb-0.5" />
                {typeof tab.badge === "number" && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="min-[390px]:hidden truncate max-w-full leading-tight">
                {tab.shortLabel}
              </span>
              <span className="hidden min-[390px]:inline truncate max-w-full leading-tight">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </Link>
          );
        })}

        {/* More Options Button */}
        <button
          type="button"
          onClick={() => setIsMoreOpen(true)}
          className="flex flex-col items-center justify-center min-h-[44px] py-1 px-0.5 sm:px-1 rounded-xl text-[10px] sm:text-[11px] font-medium text-muted-foreground hover:text-foreground flex-1 min-w-0"
          aria-label="More Options"
        >
          <MoreHorizontal className="w-5 h-5 mb-0.5" />
          <span className="truncate max-w-full leading-tight">More</span>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {isMoreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMoreOpen(false)}
          />
          <div className="relative bg-card border-t border-border rounded-t-3xl p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto shadow-2xl space-y-4 animate-slide-up z-10">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span className="font-bold text-sm text-foreground">
                  {isRecruiter ? "Recruiter Navigation" : "More Options"}
                </span>
              </div>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isRecruiter ? (
              <div className="space-y-4">
                {/* Shared Collapsible Recruiter Sidebar Sections */}
                <div className="space-y-3">
                  {recruiterNavGroups.map((group, gIdx) => {
                    const isCollapsible = Boolean(group.collapsible && group.collapseKey);
                    const isGroupCollapsed = Boolean(
                      isCollapsible &&
                        group.collapseKey &&
                        recruiterCollapsedGroups[group.collapseKey]
                    );
                    const isGroupVisible = !isGroupCollapsed;
                    const groupListId = `mobile-recruiter-group-${group.collapseKey || gIdx}`;

                    return (
                      <div key={group.collapseKey || `mobile-group-${gIdx}`} className="space-y-1">
                        {group.groupLabel && isCollapsible && group.collapseKey && (
                          <button
                            type="button"
                            aria-expanded={isGroupVisible}
                            aria-controls={groupListId}
                            data-testid={`mobile-recruiter-section-toggle-${group.collapseKey}`}
                            onClick={() => toggleRecruiterGroupCollapse(group.collapseKey!)}
                            className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/80 hover:text-foreground px-2 py-1 transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          >
                            <span>{group.groupLabel}</span>
                            <ChevronRight
                              className={cn(
                                "w-3.5 h-3.5 text-muted-foreground/70 transition-transform duration-200",
                                isGroupVisible ? "rotate-90" : "rotate-0"
                              )}
                            />
                          </button>
                        )}

                        <div
                          id={groupListId}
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
                                    onClick={() => setIsMoreOpen(false)}
                                    className={cn(
                                      "flex items-center gap-3 px-3 min-h-[42px] rounded-xl text-xs font-semibold transition-colors",
                                      active
                                        ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-sm font-bold dark:bg-foreground dark:text-background dark:shadow-none"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                                    )}
                                  >
                                    <Icon
                                      className={cn(
                                        "w-4 h-4 shrink-0",
                                        active
                                          ? "text-white dark:text-background"
                                          : "text-muted-foreground"
                                      )}
                                    />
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
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Account & Communication Shortcuts */}
                <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold pt-2 border-t border-border/60">
                  <Link
                    href="/dashboard/recruiter/messages"
                    onClick={() => setIsMoreOpen(false)}
                    className="p-2.5 rounded-xl bg-muted/60 hover:bg-muted flex items-center justify-between gap-1.5 text-foreground border border-border/50 min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Send className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">Messages</span>
                    </div>
                    {unreadRecruiterMessages > 0 && (
                      <Badge variant="blue" size="sm">
                        {unreadRecruiterMessages}
                      </Badge>
                    )}
                  </Link>
                  <Link
                    href="/dashboard/recruiter/profile"
                    onClick={() => setIsMoreOpen(false)}
                    className="p-2.5 rounded-xl bg-muted/60 hover:bg-muted flex items-center gap-2 text-foreground border border-border/50 min-w-0"
                  >
                    <User className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="truncate">Recruiter Profile</span>
                  </Link>
                  <div className="p-2.5 rounded-xl bg-muted/60 flex items-center justify-between text-foreground border border-border/50 col-span-2">
                    <span className="text-xs font-semibold text-muted-foreground">Appearance</span>
                    <ThemeToggle showLabels size="sm" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs font-semibold">
                <Link
                  href="/dashboard/communities"
                  onClick={() => setIsMoreOpen(false)}
                  className="p-2.5 sm:p-3 rounded-xl bg-muted/60 hover:bg-muted flex items-center gap-2 text-foreground border border-border/50 min-w-0"
                >
                  <Users2 className="w-4 h-4 text-blue-500 shrink-0" />
                  <span className="truncate">Communities</span>
                </Link>
                <Link
                  href="/dashboard/notifications"
                  onClick={() => setIsMoreOpen(false)}
                  className="p-2.5 sm:p-3 rounded-xl bg-muted/60 hover:bg-muted flex items-center justify-between gap-1.5 text-foreground border border-border/50 min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Bell className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="truncate">Notifications</span>
                  </div>
                  {unreadNotificationsCount > 0 && (
                    <Badge variant="rose" size="sm">
                      {unreadNotificationsCount}
                    </Badge>
                  )}
                </Link>
                <Link
                  href="/dashboard/connected-accounts"
                  onClick={() => setIsMoreOpen(false)}
                  className="p-2.5 sm:p-3 rounded-xl bg-muted/60 hover:bg-muted flex items-center gap-2 text-foreground border border-border/50 min-w-0"
                >
                  <Link2 className="w-4 h-4 text-blue-500 shrink-0" />
                  <span className="truncate">Integrations</span>
                </Link>
                <Link
                  href="/dashboard/calendar"
                  onClick={() => setIsMoreOpen(false)}
                  className="p-2.5 sm:p-3 rounded-xl bg-muted/60 hover:bg-muted flex items-center gap-2 text-foreground border border-border/50 min-w-0"
                >
                  <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span className="truncate">Calendar</span>
                </Link>
                <div className="p-2.5 sm:p-3 rounded-xl bg-muted/60 flex items-center justify-between text-foreground border border-border/50 col-span-2">
                  <span className="text-xs font-semibold text-muted-foreground">Appearance</span>
                  <ThemeToggle showLabels size="sm" />
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={() => {
                  logout();
                  setIsMoreOpen(false);
                  router.push("/login");
                }}
                className="w-full p-3 rounded-xl bg-primary/10 text-rose-600 dark:text-rose-400 font-semibold text-xs flex items-center justify-center gap-2 border border-rose-500/20 hover:bg-primary/20 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of CommandSkill</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  MessageSquare,
  Menu,
  X,
  ExternalLink,
  Briefcase,
  CheckCircle2,
  Calendar,
  Plus,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useQuickActionsOptional } from "@/context/QuickActionsContext";
import { resolveWorkspaceId } from "@/components/shared/sidebar/nav-config";
import { getTimeAwareGreeting, cn } from "@/lib/utils";
import type { UserRole } from "@/types";

export interface TopHeaderProps {
  onOpenMobileDrawer?: () => void;
  role?: UserRole;
  title?: string;
  subtitle?: string;
}

export function TopHeader({ onOpenMobileDrawer, role: overrideRole, title, subtitle }: TopHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role } = useAuth();
  const effectiveRole = (overrideRole || role || "STUDENT") as UserRole;
  const workspaceId = resolveWorkspaceId(effectiveRole, pathname);

  const isCollege = workspaceId === "college";
  const isAdmin = workspaceId === "admin";
  const isRecruiter = workspaceId === "recruiter";
  const isStudent = workspaceId === "student";

  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    recruiterNotifications,
    unreadRecruiterNotificationsCount,
    markRecruiterNotificationAsRead,
    markAllRecruiterNotificationsAsRead,
    conversations,
    recruiterConversations,
  } = useData();

  const unreadMessagesTotal = useMemo(
    () =>
      isRecruiter
        ? recruiterConversations.filter((c) => c.lastMessage.isUnread).length
        : conversations.filter((c) => c.lastMessage.isUnread).length,
    [isRecruiter, recruiterConversations, conversations]
  );

  const [greeting, setGreeting] = useState("Hello");
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const quickActions = useQuickActionsOptional();

  useEffect(() => {
    setGreeting(getTimeAwareGreeting(new Date()));
  }, []);

  // Global Cmd+K / Ctrl+K keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen]);

  const activeNotifications = isRecruiter ? recruiterNotifications : notifications;
  const activeUnreadCount = isRecruiter ? unreadRecruiterNotificationsCount : unreadNotificationsCount;
  const recentNotifications = useMemo(
    () => activeNotifications.slice(0, 4),
    [activeNotifications]
  );

  const notificationsPageUrl = isCollege
    ? "/college/notifications"
    : isAdmin
    ? "/admin/notifications"
    : isRecruiter
    ? "/dashboard/recruiter/notifications"
    : "/dashboard/notifications";

  const messagesPageUrl = isCollege
    ? "/college/messages"
    : isAdmin
    ? "/admin/messages"
    : isRecruiter
    ? "/dashboard/recruiter/messages"
    : "/dashboard/messages";

  const calendarPageUrl = isCollege
    ? "/college/interviews"
    : isAdmin
    ? "/admin/schedules"
    : isRecruiter
    ? "/dashboard/recruiter/calendar"
    : "/dashboard/calendar";

  const profilePageUrl = isCollege
    ? "/college/profile"
    : isAdmin
    ? "/admin/settings"
    : isRecruiter
    ? "/dashboard/recruiter/company"
    : "/dashboard/profile";

  const searchPlaceholder = isCollege
    ? "Search placement drives, batches, students..."
    : isAdmin
    ? "Search users, audit logs, verification requests..."
    : isRecruiter
    ? "Search candidates, skills, drives, interviews..."
    : "Search jobs, companies, skills, drives...";

  const statusBadge = isCollege ? (
    <Badge variant="emerald" size="sm" className="hidden md:inline-flex font-semibold text-[11px]">
      Placement Season &apos;26
    </Badge>
  ) : isAdmin ? (
    <Badge variant="purple" size="sm" className="hidden md:inline-flex font-semibold text-[11px]">
      Command Center
    </Badge>
  ) : isRecruiter ? (
    <Badge variant="gradient" size="sm" className="hidden md:inline-flex font-semibold text-[11px]">
      Active Hiring
    </Badge>
  ) : (
    <Badge variant="lavender" size="sm" className="hidden md:inline-flex font-semibold text-[11px]">
      Open to Summer &apos;26
    </Badge>
  );

  const isStudentDashboardHome =
    !isCollege && !isAdmin && !isRecruiter && pathname === "/dashboard";

  return (
    <>
      {isStudentDashboardHome && (
        <header
          data-testid="student-mobile-header"
          className="lg:hidden h-14 border-b border-border/70 dark:border-white/[0.06] bg-background/95 dark:bg-[#080b12]/95 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-2 px-3.5 sm:px-6 w-full"
        >
          <Link
            href="/dashboard"
            className="flex items-center gap-2 min-w-0 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs tracking-tight shrink-0">
              CS
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground truncate">
              CommandSkill
            </span>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle size="sm" className="shrink-0" />
          </div>
        </header>
      )}

      <header
        className={cn(
          "border-b border-border/70 bg-card/85 backdrop-blur-xl sticky top-0 z-30 items-center justify-between gap-1.5 sm:gap-4 px-2.5 sm:px-6 lg:px-8 w-full shadow-[0_4px_20px_-4px_rgba(37,99,235,0.04)] dark:shadow-none",
          isAdmin ? "h-14 sm:h-16" : "h-16",
          isStudentDashboardHome ? "hidden" : "flex"
        )}
      >
        {/* Left: Mobile Menu Trigger (non-student roles) + Global Search Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-0">
          {onOpenMobileDrawer && !isStudent && (
            <button
              onClick={onOpenMobileDrawer}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors shrink-0"
              aria-label="Open navigation drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          {/* Search Bar Input / Trigger */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className={cn(
              "flex items-center relative group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl",
              isAdmin
                ? "w-9 h-9 min-[460px]:w-auto min-[460px]:flex-1 min-[460px]:min-w-0 min-[460px]:max-w-xs sm:flex-initial sm:w-64 md:w-80"
                : "flex-1 min-w-0 max-w-xs sm:flex-initial sm:w-64 md:w-80"
            )}
            aria-label="Global search (Press ⌘K to open)"
          >
            {isAdmin ? (
              <>
                <span className="min-[460px]:hidden w-9 h-9 rounded-xl bg-muted/50 hover:bg-muted/80 border border-border/70 flex items-center justify-center text-muted-foreground group-hover:text-foreground transition-colors">
                  <Search className="w-4 h-4" />
                </span>
                <div className="hidden min-[460px]:flex w-full pl-9 pr-3 sm:pr-14 py-1.5 bg-muted/50 hover:bg-muted/80 border border-border/70 text-foreground rounded-xl text-xs h-9 items-center transition-all shadow-2xs min-w-0 relative">
                  <Search className="absolute left-3 w-4 h-4 text-muted-foreground z-10 group-hover:text-foreground transition-colors" />
                  <span className="truncate text-muted-foreground group-hover:text-foreground/80">
                    {searchPlaceholder}
                  </span>
                </div>
                <kbd className="hidden sm:inline-flex absolute right-2 px-1.5 py-0.5 rounded bg-card border border-border/80 text-[10px] font-mono text-muted-foreground shadow-2xs">
                  ⌘K
                </kbd>
              </>
            ) : (
              <>
                <Search className="absolute left-2.5 sm:left-3 w-4 h-4 text-muted-foreground z-10 group-hover:text-foreground transition-colors" />
                <div className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-14 py-1.5 bg-muted/50 hover:bg-muted/80 border border-border/70 text-foreground rounded-xl text-xs h-9 flex items-center transition-all shadow-2xs min-w-0">
                  <span className="truncate text-muted-foreground group-hover:text-foreground/80">
                    {searchPlaceholder}
                  </span>
                </div>
                <kbd className="hidden sm:inline-flex absolute right-2 px-1.5 py-0.5 rounded bg-card border border-border/80 text-[10px] font-mono text-muted-foreground shadow-2xs">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        </div>

        {/* Center / Right: Greeting, Status, Quick Actions (Mobile), Messages, Calendar, Notifications, Avatar */}
        <div className={cn("flex items-center shrink-0", isAdmin ? "gap-1.5 sm:gap-2 lg:gap-3" : "gap-1 sm:gap-2 lg:gap-3")}>
          {/* Greeting & Status Badge */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-foreground">
              {greeting},{" "}
              <span className="text-blue-600 dark:text-blue-400">
                {user?.name ? user.name.split(" ")[0] : "there"}
              </span>
            </span>
            {statusBadge}
          </div>

          {/* Mobile/Tablet Quick Actions Trigger (replaces overlapping bottom-right FAB below lg) */}
          {quickActions?.hasQuickActions && quickActions.actions.length > 0 && (
            <div className="relative lg:hidden">
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen(false);
                  setIsQuickMenuOpen((prev) => !prev);
                }}
                className={cn(
                  "w-9 h-9 flex items-center justify-center rounded-xl transition-colors border cursor-pointer",
                  isQuickMenuOpen
                    ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                    : "bg-blue-600/10 text-blue-600 dark:text-blue-400 border-blue-500/25 hover:bg-blue-600/20"
                )}
                aria-label="Quick Actions"
                aria-expanded={isQuickMenuOpen}
                title="Quick Actions"
              >
                <Plus className={cn("w-4 h-4 transition-transform duration-150", isQuickMenuOpen && "rotate-45")} />
              </button>

              {isQuickMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsQuickMenuOpen(false)}
                  />
                  <div className="fixed inset-x-3 top-[4.25rem] sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-64 rounded-2xl bg-card border border-border shadow-xl z-50 overflow-hidden animate-fade-in">
                    <div className="px-3.5 py-2.5 border-b border-border/70 flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">Quick Actions</span>
                      <button
                        type="button"
                        onClick={() => setIsQuickMenuOpen(false)}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                        aria-label="Close quick actions menu"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-2 space-y-1">
                      {quickActions.actions.map((action) => {
                        const Icon = action.icon;
                        return (
                          <button
                            key={action.id}
                            type="button"
                            onClick={() => {
                              setIsQuickMenuOpen(false);
                              action.onClick();
                            }}
                            className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors text-xs font-semibold text-foreground"
                          >
                            <div
                              className={`w-7 h-7 rounded-lg bg-gradient-to-br ${action.color} flex items-center justify-center text-white shrink-0 shadow-xs`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <span className="truncate">{action.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Messages Link */}
          <Link
            href={messagesPageUrl}
            className={cn(
              "relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors border border-transparent hover:border-border/60 shrink-0",
              pathname.includes("/messages") && "bg-muted text-foreground"
            )}
            aria-label="Messages"
            title="Messages"
          >
            <MessageSquare className="w-4 h-4" />
            {unreadMessagesTotal > 0 && (
              <span
                className={cn(
                  "absolute min-w-[16px] h-[16px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-card shadow-xs",
                  isAdmin ? "top-0 right-0" : "-top-0.5 -right-0.5 min-w-[17px] h-[17px]"
                )}
              >
                {unreadMessagesTotal > 9 ? "9+" : unreadMessagesTotal}
              </span>
            )}
          </Link>

          {/* Calendar Link */}
          <Link
            href={calendarPageUrl}
            className={cn(
              isAdmin
                ? "flex relative w-9 h-9 sm:w-10 sm:h-10 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors border border-transparent hover:border-border/60 shrink-0"
                : "hidden min-[400px]:flex relative w-9 h-9 sm:w-10 sm:h-10 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors border border-transparent hover:border-border/60 shrink-0",
              (pathname.includes("/calendar") || (isAdmin && pathname.includes("/schedules"))) && "bg-muted text-foreground"
            )}
            aria-label="Calendar"
            title="Calendar"
          >
            <Calendar className="w-4 h-4" />
          </Link>

          {/* Notifications Dropdown Container */}
          <div className="relative">
            <button
              onClick={() => {
                setIsQuickMenuOpen(false);
                setIsNotifOpen((prev) => !prev);
              }}
              className={cn(
                "relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors border border-transparent hover:border-border/60 cursor-pointer shrink-0",
                isNotifOpen && "bg-muted text-foreground"
              )}
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {activeUnreadCount > 0 && (
                <span
                  className={cn(
                    "absolute min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-card shadow-xs",
                    isAdmin ? "top-0 right-0" : "-top-0.5 -right-0.5 min-w-[17px] h-[17px]"
                  )}
                >
                  {activeUnreadCount > 9 ? "9+" : activeUnreadCount}
                </span>
              )}
            </button>

            {/* Notifications Menu */}
            {isNotifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsNotifOpen(false)}
                />
                <div className="fixed inset-x-3 top-[4.25rem] sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-2xl bg-card border border-border shadow-xl z-50 overflow-hidden animate-fade-in">
                  <div className="p-3.5 border-b border-border/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-xs text-foreground">Notifications</span>
                      {activeUnreadCount > 0 && (
                        <Badge variant="rose" size="sm" className="shrink-0">
                          {activeUnreadCount} New
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {activeUnreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isRecruiter) markAllRecruiterNotificationsAsRead();
                            else markAllNotificationsAsRead();
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground font-semibold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      <Link
                        href={notificationsPageUrl}
                        onClick={() => setIsNotifOpen(false)}
                        className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        View All
                      </Link>
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                    {recentNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground">
                        No notifications to display.
                      </div>
                    ) : (
                      recentNotifications.map((notif) => (
                        <button
                          type="button"
                          key={notif.id}
                          onClick={() => {
                            if (isRecruiter) markRecruiterNotificationAsRead(notif.id);
                            else markNotificationAsRead(notif.id);
                            setIsNotifOpen(false);
                            if ((notif as any).actionUrl) {
                              router.push((notif as any).actionUrl);
                            }
                          }}
                          className={cn(
                            "w-full text-left p-3 text-xs transition-colors hover:bg-muted/40 flex items-start gap-2.5 cursor-pointer",
                            !notif.isRead && "bg-blue-500/5"
                          )}
                        >
                          <div
                            className={cn(
                              "w-2 h-2 rounded-full mt-1.5 shrink-0",
                              notif.isRead ? "bg-muted-foreground/30" : "bg-blue-500"
                            )}
                          />
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <p className="font-semibold text-foreground text-xs line-clamp-1">{notif.title}</p>
                            <p className="text-muted-foreground text-[11px] line-clamp-2">
                              {(notif as any).description || (notif as any).message}
                            </p>
                            <span className="text-[10px] text-muted-foreground/70">{notif.timestamp}</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Profile Avatar Link */}
          <Link href={profilePageUrl} className="shrink-0 group" title="Account profile">
            <Avatar
              src={user?.avatar}
              name={user?.name || "User"}
              size="sm"
              className="ring-2 ring-transparent group-hover:ring-blue-500/50 transition-all"
            />
          </Link>
        </div>
      </header>

      {/* Global Cmd+K Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-3 sm:px-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className="relative w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-10 animate-fade-in">
            <div className="flex items-center px-3.5 sm:px-4 border-b border-border/80 gap-2">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="flex-1 min-w-0 h-12 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 text-xs text-muted-foreground">
              <p className="px-2 py-1 font-semibold uppercase tracking-wider text-[10px]">Quick Navigation</p>
              <div className="mt-1 space-y-1">
                <Link
                  href={isCollege ? "/dashboard/college" : isAdmin ? "/admin" : isRecruiter ? "/dashboard/recruiter" : "/dashboard"}
                  onClick={() => setIsSearchOpen(false)}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-muted/70 text-foreground transition-colors min-w-0"
                >
                  <span className="truncate">Dashboard Workspace</span>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                </Link>
                <Link
                  href="/dashboard/drives"
                  onClick={() => setIsSearchOpen(false)}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-muted/70 text-foreground transition-colors min-w-0"
                >
                  <span className="truncate">Recruitment &amp; Placement Drives</span>
                  <Briefcase className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

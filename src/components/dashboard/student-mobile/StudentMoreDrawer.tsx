"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  Laptop,
  Lock,
  LogOut,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useProfileStrength } from "@/lib/use-profile-strength";
import { clampProfileStrength } from "@/lib/profile-strength";
import { cn } from "@/lib/utils";
import {
  type StudentMoreDrawerGroup,
  isDrawerItemActive,
} from "@/components/shared/sidebar/student-mobile-nav";
import type { SidebarBadgeSpec } from "@/components/shared/sidebar/types";

export interface StudentMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pathname: string;
  currentSearch: string;
  groups: StudentMoreDrawerGroup[];
}

function renderDrawerBadge(spec: SidebarBadgeSpec | null | undefined, active: boolean) {
  if (!spec || spec.value === undefined || spec.value === null || spec.value === 0) {
    return null;
  }
  const isLocked = String(spec.value).toLowerCase().includes("locked");
  return (
    <Badge
      variant={spec.variant || "blue"}
      size="sm"
      className={cn(
        "text-[10px] px-1.5 py-0 h-5 font-semibold shrink-0 inline-flex items-center gap-1",
        active && "border-blue-500/30"
      )}
    >
      {isLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
      <span>{spec.value}</span>
    </Badge>
  );
}

export function StudentMoreDrawer({
  isOpen,
  onClose,
  pathname,
  currentSearch,
  groups,
}: StudentMoreDrawerProps) {
  const { isDemo, user, switchRole, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
    isComplete: isProfileComplete,
  } = useProfileStrength();

  // Prevent background page scrolling while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const clampedStrength =
    profileStrength !== null ? clampProfileStrength(profileStrength) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Student navigation menu"
      data-testid="student-more-drawer"
      className="fixed inset-0 z-50 lg:hidden flex justify-end"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        data-testid="student-more-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
      />

      {/* Full-Height Mobile Drawer Panel */}
      <div className="relative z-10 h-full h-[100dvh] w-full max-w-[360px] bg-card dark:bg-[#0c1018] border-l border-border/80 dark:border-white/[0.08] shadow-2xl flex flex-col min-h-0">
        {/* Pinned Top Student Identity Header */}
        <div className="px-4 py-3.5 border-b border-border/70 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0 bg-card dark:bg-[#0c1018]">
          <div className="min-w-0 flex-1">
            <Link
              href="/dashboard/profile"
              onClick={onClose}
              className="group inline-flex items-center gap-3 max-w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Avatar
                src={user?.avatar}
                name={user?.name || "Student"}
                size="md"
                className="rounded-full ring-2 ring-blue-500/30 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                  {user?.name || "CommandSkill Student"}
                </p>
                <p className="text-xs text-muted-foreground truncate">Student</p>
              </div>
            </Link>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Groups */}
        <nav
          aria-label="More student navigation"
          className="flex-1 overflow-y-auto overscroll-contain min-h-0 px-4 py-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4"
        >
          {groups.map((group, groupIndex) => (
            <section
              key={group.id}
              aria-labelledby={`drawer-group-${group.id}`}
              className={cn(
                "space-y-1.5",
                groupIndex > 0 && "pt-3.5 border-t border-border/60 dark:border-white/[0.07]"
              )}
            >
              <h2
                id={`drawer-group-${group.id}`}
                className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {group.title}
              </h2>

              <div className="space-y-1">
                {group.items.map((item) => {
                  if (item.kind === "profile-strength") {
                    if (isStrengthLoading) {
                      return (
                        <div
                          key={item.id}
                          className="px-3 py-2 rounded-xl space-y-2 animate-pulse"
                        >
                          <div className="h-3 w-28 rounded bg-muted" />
                          <div className="h-1.5 w-full rounded bg-muted" />
                        </div>
                      );
                    }

                    if (!hasStrengthData || profileStrength === null) {
                      return null;
                    }

                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={onClose}
                        data-testid="more-drawer-profile-complete"
                        className="block px-3 py-2 rounded-xl bg-transparent border border-transparent hover:bg-muted/45 dark:hover:bg-white/[0.04] transition-colors space-y-2 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-foreground flex items-center gap-2 min-w-0">
                            {isProfileComplete ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : null}
                            <span className="truncate">
                              {isProfileComplete ? "Profile Complete" : "Profile Complete"}
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                isProfileComplete
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-blue-600 dark:text-blue-400"
                              )}
                            >
                              {clampedStrength}%
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-muted dark:bg-white/[0.08] overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              isProfileComplete ? "bg-emerald-500" : "bg-blue-600"
                            )}
                            style={{ width: `${clampedStrength}%` }}
                          />
                        </div>
                      </Link>
                    );
                  }

                  const Icon = item.icon;
                  const active = isDrawerItemActive(pathname, currentSearch, item);

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between gap-3 px-3 min-h-[44px] py-2 rounded-xl text-[13px] font-medium transition-colors border",
                        active
                          ? "bg-blue-600/12 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 border-blue-500/25 font-semibold"
                          : "border-transparent text-foreground/85 dark:text-slate-300 hover:bg-muted/60 dark:hover:bg-white/[0.05] hover:text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Icon
                          className={cn(
                            "w-4 h-4 shrink-0",
                            active
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-muted-foreground dark:text-slate-400"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {renderDrawerBadge(item.badge, active)}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

          {/* Theme & Account Controls */}
          <section
            aria-label="Appearance and account controls"
            className="pt-3.5 border-t border-border/60 dark:border-white/[0.07] space-y-2.5"
          >
            <div className="p-2.5 rounded-xl bg-muted/35 dark:bg-white/[0.03] border border-border/70 dark:border-white/[0.07] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">
                <span>Appearance</span>
                <span className="capitalize font-medium">{theme}</span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-muted/70 dark:bg-black/25 border border-border/50 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={cn(
                    "min-h-[36px] rounded-md flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                    theme === "light"
                      ? "bg-card text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("system")}
                  className={cn(
                    "min-h-[36px] rounded-md flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                    theme === "system"
                      ? "bg-card text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>System</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "min-h-[36px] rounded-md flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                    theme === "dark"
                      ? "bg-card text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className={isDemo ? "grid grid-cols-2 gap-2" : "grid grid-cols-1"}>
              {isDemo && (<button
                type="button"
                onClick={async () => {
                  onClose();
                  const res = await switchRole("RECRUITER");
                  window.location.href = res?.redirectUrl || "/dashboard/recruiter";
                }}
                className="min-h-[44px] px-3 rounded-xl border border-border/70 dark:border-white/[0.08] bg-muted/30 dark:bg-white/[0.03] hover:bg-muted/60 dark:hover:bg-white/[0.06] text-xs font-medium text-foreground flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span>Switch Role</span>
              </button>)}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  logout();
                  window.location.href = "/login";
                }}
                className="min-h-[44px] px-3 rounded-xl border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/15 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </section>
        </nav>
      </div>
    </div>
  );
}

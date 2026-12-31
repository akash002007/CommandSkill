"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  Laptop,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useProfileStrength } from "@/lib/use-profile-strength";
import { clampProfileStrength } from "@/lib/profile-strength";
import { cn } from "@/lib/utils";
import type { WorkspaceNavConfig } from "./types";

export interface UserMenuProps {
  config: WorkspaceNavConfig;
  isCollapsed: boolean;
  onNavigate?: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

export function UserMenu({
  config,
  isCollapsed,
  onNavigate,
  onSwitchRole,
  onLogout,
}: UserMenuProps) {
  const { user, isDemo } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsedTooltipOpen, setIsCollapsedTooltipOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isStudentWorkspace = config.id === "student";
  const {
    strength: profileStrength,
    isLoading: isStrengthLoading,
    hasData: hasStrengthData,
    isComplete: isProfileComplete,
  } = useProfileStrength();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setIsCollapsedTooltipOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const clampedStrength =
    profileStrength !== null ? clampProfileStrength(profileStrength) : 0;
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference - (clampedStrength / 100) * ringCircumference;
  const showStudentProgress = isStudentWorkspace && (isStrengthLoading || hasStrengthData);
  const showCollapsedTooltip = isCollapsed && !isOpen && isCollapsedTooltipOpen;

  const triggerAriaLabel =
    isStudentWorkspace && hasStrengthData && !isStrengthLoading && profileStrength !== null
      ? isProfileComplete
        ? `${user?.name || "User"} — Profile complete`
        : `${user?.name || "User"} — Profile ${clampedStrength}% complete`
      : `${user?.name || "CommandSkill User"} (${config.userRoleSubtitle})`;

  return (
    <div
      className={cn(
        "p-3 border-t",
        isStudentWorkspace
          ? "bg-card dark:bg-[#0a0d16] border-border/80 dark:border-white/[0.06]"
          : "border-border/80 bg-card"
      )}
    >
      <div
        ref={containerRef}
        className="relative"
      >
        {/* Compact Tooltip Only in Collapsed Rail Mode */}
        {showCollapsedTooltip && (
          <div
            role="tooltip"
            className="absolute z-50 left-full bottom-0 pl-2 pointer-events-none"
          >
            <div className="px-2.5 py-1.5 rounded-lg bg-popover text-popover-foreground border border-border shadow-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap animate-fade-in">
              <span>{user?.name || "Account"}</span>
              {showStudentProgress && !isStrengthLoading && hasStrengthData && profileStrength !== null && (
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-bold",
                    isProfileComplete
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-blue-500/15 text-blue-500"
                  )}
                >
                  {isProfileComplete ? "100%" : `${clampedStrength}%`}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Full Account Dropdown Menu */}
        {isOpen && (
          <div
            className={cn(
              "absolute z-50",
              isCollapsed ? "left-full bottom-0 pl-2 w-64" : "bottom-full left-0 right-0 pb-2"
            )}
          >
            <div
              role="menu"
              aria-label="Account menu"
              className="rounded-2xl bg-card dark:bg-[#111520] border border-border dark:border-white/[0.08] shadow-2xl p-2 text-xs space-y-1.5 animate-fade-in max-h-[70vh] overflow-y-auto"
            >
              {/* Compact Header inside dropdown (helpful in collapsed mode) */}
              <div className="px-2.5 py-1.5 border-b border-border/60">
                <p className="font-bold text-foreground truncate">
                  {user?.name || "CommandSkill User"}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {config.userRoleSubtitle}
                </p>
              </div>

              {/* Student Profile Strength Link */}
              {showStudentProgress && (
                <div className="border-b border-border/60 pb-1.5">
                  {isStrengthLoading ? (
                    <div className="p-2 space-y-2 animate-pulse">
                      <div className="h-3 w-28 rounded bg-muted" />
                      <div className="h-1.5 w-full rounded bg-muted" />
                    </div>
                  ) : (
                    hasStrengthData &&
                    profileStrength !== null && (
                      <Link
                        href="/dashboard/profile"
                        role="menuitem"
                        onClick={() => {
                          setIsOpen(false);
                          onNavigate?.();
                        }}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        {isProfileComplete ? (
                          <div className="flex items-center gap-2 font-semibold text-foreground">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Profile complete</span>
                          </div>
                        ) : (
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <span className="font-semibold text-foreground block">
                              Profile {clampedStrength}% complete
                            </span>
                            <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                                style={{ width: `${clampedStrength}%` }}
                              />
                            </div>
                          </div>
                        )}
                        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      </Link>
                    )
                  )}
                </div>
              )}

              {/* Workspace Profile & Settings Links */}
              {config.userMenuLinks.length > 0 && (
                <div className="space-y-0.5 border-b border-border/60 pb-1.5">
                  {config.userMenuLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        role="menuitem"
                        onClick={() => {
                          setIsOpen(false);
                          onNavigate?.();
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Inline Theme Switcher (Light / System / Dark) */}
              <div className="px-2 py-1.5 border-b border-border/60 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Theme</span>
                  <span className="capitalize font-medium">{theme}</span>
                </div>
                <div className="grid grid-cols-3 p-0.5 rounded-lg bg-muted/70 border border-border/50 gap-1">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={cn(
                      "py-1.5 rounded-md flex items-center justify-center gap-1 font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      theme === "light"
                        ? "bg-card text-foreground shadow-xs border border-border/80"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    aria-label="Light theme"
                  >
                    <Sun className="w-3 h-3" />
                    <span className="text-[11px]">Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("system")}
                    className={cn(
                      "py-1.5 rounded-md flex items-center justify-center gap-1 font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      theme === "system"
                        ? "bg-card text-foreground shadow-xs border border-border/80"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    aria-label="System theme"
                  >
                    <Laptop className="w-3 h-3" />
                    <span className="text-[11px]">System</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={cn(
                      "py-1.5 rounded-md flex items-center justify-center gap-1 font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      theme === "dark"
                        ? "bg-card text-foreground shadow-xs border border-border/80"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    aria-label="Dark theme"
                  >
                    <Moon className="w-3 h-3" />
                    <span className="text-[11px]">Dark</span>
                  </button>
                </div>
              </div>

              {/* Switch Role & Logout Actions */}
              <div className="space-y-0.5 pt-0.5">
                {isDemo && (<button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onSwitchRole();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>Switch Role</span>
                </button>)}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Compact User Row Trigger */}
        <button
          type="button"
          onClick={() => {
            setIsCollapsedTooltipOpen(false);
            setIsOpen((prev) => !prev);
          }}
          onMouseEnter={() => {
            if (isCollapsed) setIsCollapsedTooltipOpen(true);
          }}
          onMouseLeave={() => {
            if (isCollapsed) setIsCollapsedTooltipOpen(false);
          }}
          onFocus={() => {
            if (isCollapsed) setIsCollapsedTooltipOpen(true);
          }}
          onBlur={() => {
            if (isCollapsed) setIsCollapsedTooltipOpen(false);
          }}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={triggerAriaLabel}
          title={isCollapsed ? `${user?.name || "Account"} (${config.userRoleSubtitle})` : undefined}
          className={cn(
            "w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
            isStudentWorkspace
              ? "bg-transparent hover:bg-muted/45 dark:hover:bg-white/[0.04]"
              : "border bg-muted/40 hover:bg-muted/70 border-border/60",
            isCollapsed && "justify-center px-1.5"
          )}
        >
          <div className="relative w-[42px] h-[42px] flex items-center justify-center shrink-0">
            {showStudentProgress && (
              isStrengthLoading ? (
                <span
                  className="absolute inset-0.5 rounded-full border-2 border-muted-foreground/20 animate-pulse pointer-events-none"
                  aria-hidden="true"
                />
              ) : (
                hasStrengthData && (
                  <svg
                    viewBox="0 0 42 42"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="21"
                      cy="21"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="text-muted-foreground/20"
                    />
                    <circle
                      cx="21"
                      cy="21"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className={cn(
                        "transition-all duration-500 ease-out",
                        isProfileComplete
                          ? "text-emerald-500"
                          : "text-blue-600 dark:text-blue-400"
                      )}
                    />
                  </svg>
                )
              )
            )}

            <Avatar src={user?.avatar} name={user?.name || "User"} size="sm" />

            {showStudentProgress && !isStrengthLoading && isProfileComplete && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white border-2 border-card flex items-center justify-center shadow-xs"
                title="Profile complete"
              >
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            )}
          </div>

          {!isCollapsed && (
            <>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-bold text-xs text-foreground truncate">
                  {user?.name || "CommandSkill User"}
                </span>
                <span className="text-[10px] text-muted-foreground truncate font-medium">
                  {config.userRoleSubtitle}
                </span>
              </div>
              <ChevronUp
                className={cn(
                  "w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200",
                  isOpen ? "rotate-180" : "rotate-0"
                )}
              />
            </>
          )}
        </button>
      </div>
    </div>
  );
}


"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type {
  SidebarBadgeContext,
  SidebarBadgeSpec,
  SidebarBadgeVariant,
  SidebarNavChildItemConfig,
  SidebarNavItemConfig,
  WorkspaceNavConfig,
} from "./types";
import { UserMenu } from "./UserMenu";

const COLLAPSE_STORAGE_KEY = "commandskill_sidebar_groups_collapsed";

interface FloatingTooltipState {
  label: string;
  badge?: string | number;
  top: number;
  left: number;
}

export function isRouteActive(
  pathname: string,
  href?: string,
  exact?: boolean,
  matchPrefixes?: string[],
  currentSearch?: string
): boolean {
  if (!href) return false;
  const [hrefPath, hrefQuery] = href.split("?");

  if (hrefQuery) {
    const targetParams = new URLSearchParams(hrefQuery);
    const targetTab = targetParams.get("tab");
    const activeParams = new URLSearchParams(currentSearch || "");
    const activeTab = activeParams.get("tab");

    if (targetTab) {
      if (pathname === hrefPath) {
        return activeTab ? activeTab === targetTab : targetTab === "overview";
      }
      if (matchPrefixes && matchPrefixes.length > 0) {
        return matchPrefixes.some((prefix) => {
          const [prefixPath] = prefix.split("?");
          return (
            !prefix.includes("?") &&
            (pathname === prefixPath || pathname.startsWith(`${prefixPath}/`))
          );
        });
      }
      return false;
    }
  }

  if (exact) {
    return pathname === hrefPath;
  }
  const prefixes = matchPrefixes && matchPrefixes.length > 0 ? matchPrefixes : [hrefPath];
  return prefixes.some((prefix) => {
    const [prefixPath, prefixQuery] = prefix.split("?");
    if (prefixQuery) {
      const targetParams = new URLSearchParams(prefixQuery);
      const targetTab = targetParams.get("tab");
      const activeParams = new URLSearchParams(currentSearch || "");
      const activeTab = activeParams.get("tab");
      if (pathname === prefixPath) {
        return activeTab ? activeTab === targetTab : targetTab === "overview";
      }
      return false;
    }
    return pathname === prefixPath || pathname.startsWith(`${prefixPath}/`);
  });
}

function SidebarSearchTracker({
  onSearchChange,
}: {
  onSearchChange: (search: string) => void;
}) {
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();

  useEffect(() => {
    onSearchChange(serialized ? `?${serialized}` : "");
  }, [serialized, onSearchChange]);

  return null;
}

function getCollapsedDotColor(variant?: SidebarBadgeVariant): string {
  switch (variant) {
    case "emerald":
      return "bg-emerald-500";
    case "blue":
      return "bg-blue-500";
    case "rose":
      return "bg-rose-500";
    default:
      return "bg-purple-600";
  }
}

export interface SidebarShellProps {
  config: WorkspaceNavConfig;
  badgeContext: SidebarBadgeContext;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
  className?: string;
}

export function SidebarShell({
  config,
  badgeContext,
  isCollapsed,
  onToggleCollapse,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  onSwitchRole,
  onLogout,
  className,
}: SidebarShellProps) {
  const pathname = usePathname();
  const [currentSearch, setCurrentSearch] = useState("");
  const isStudentWorkspace = config.id === "student";
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [tooltip, setTooltip] = useState<FloatingTooltipState | null>(null);
  const [openFlyoutId, setOpenFlyoutId] = useState<string | null>(null);
  const [flyoutCoords, setFlyoutCoords] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLLAPSE_STORAGE_KEY);
      if (saved) {
        setCollapsedGroups(JSON.parse(saved));
      }
    } catch {
      // Ignore localStorage failures
    }
  }, []);

  // Auto-expand any collapsible parent item or section when a child route becomes active
  useEffect(() => {
    setCollapsedGroups((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const section of config.sections) {
        if (section.collapsible && section.collapseKey) {
          const sectionActive = section.items.some((item) =>
            item.href
              ? isRouteActive(pathname, item.href, item.exact, item.matchPrefixes)
              : Boolean(
                  item.children?.some((child) =>
                    isRouteActive(pathname, child.href, child.exact, child.matchPrefixes)
                  )
                )
          );
          if (sectionActive && next[section.collapseKey]) {
            next[section.collapseKey] = false;
            changed = true;
          }
        }
        for (const item of section.items) {
          if (item.children && item.collapseKey) {
            const childActive = item.children.some((child) =>
              isRouteActive(pathname, child.href, child.exact, child.matchPrefixes)
            );
            if (childActive && next[item.collapseKey]) {
              next[item.collapseKey] = false;
              changed = true;
            }
          }
        }
      }
      if (changed) {
        try {
          localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore localStorage failures
        }
        return next;
      }
      return prev;
    });
    setOpenFlyoutId(null);
    setTooltip(null);
  }, [pathname, config.sections]);

  useEffect(() => {
    if (!openFlyoutId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenFlyoutId(null);
    };
    const handleOutside = () => setOpenFlyoutId(null);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("mousedown", handleOutside);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("mousedown", handleOutside);
    };
  }, [openFlyoutId]);

  const toggleGroupCollapse = (key: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore localStorage failures
      }
      return next;
    });
  };

  const showFloatingTooltip = (
    target: HTMLElement,
    label: string,
    badgeSpec?: SidebarBadgeSpec | null
  ) => {
    if (!isCollapsed) return;
    const rect = target.getBoundingClientRect();
    setTooltip({
      label,
      badge: badgeSpec?.value,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideFloatingTooltip = () => setTooltip(null);

  const renderBadge = (spec: SidebarBadgeSpec | null | undefined, active: boolean) => {
    if (!spec || spec.value === undefined || spec.value === null || spec.value === 0) {
      return null;
    }
    return (
      <Badge
        variant={spec.variant || "purple"}
        size="sm"
        className={cn(
          "text-[10px] px-1.5 py-0 h-4 font-bold shrink-0",
          active && "bg-white/20 text-white border-transparent dark:bg-background dark:text-foreground"
        )}
      >
        {spec.value}
      </Badge>
    );
  };

  const renderLeafLink = (
    item: SidebarNavItemConfig | SidebarNavChildItemConfig,
    isChild = false
  ) => {
    if (!item.href) return null;
    if (item.roles && !item.roles.includes(badgeContext.activeRole)) return null;

    const Icon = item.icon;
    const active = isRouteActive(
      pathname,
      item.href,
      item.exact,
      item.matchPrefixes,
      currentSearch
    );
    const badgeSpec = item.badge ? item.badge(badgeContext) : null;
    const hasVisibleBadge =
      badgeSpec !== null &&
      badgeSpec.value !== undefined &&
      badgeSpec.value !== null &&
      badgeSpec.value !== 0;

    return (
      <Link
        key={item.id}
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        title={isCollapsed ? item.label : undefined}
        onClick={() => {
          setTooltip(null);
          onCloseMobileDrawer();
        }}
        onMouseEnter={(e) => showFloatingTooltip(e.currentTarget, item.label, badgeSpec)}
        onMouseLeave={hideFloatingTooltip}
        onFocus={(e) => showFloatingTooltip(e.currentTarget, item.label, badgeSpec)}
        onBlur={hideFloatingTooltip}
        className={cn(
          "flex items-center gap-3 rounded-xl font-semibold transition-all group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 focus-visible:ring-offset-card",
          isChild ? "px-3 h-9 text-[12px]" : isStudentWorkspace ? "px-3.5 h-10 text-[13px]" : "px-3 h-10 text-xs",
          isCollapsed && "justify-center px-0",
          active
            ? isStudentWorkspace
              ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20 dark:bg-gradient-to-r dark:from-[#1d4ed8]/85 dark:to-[#1e3a8a]/50 dark:text-white dark:border dark:border-blue-500/25 dark:shadow-none font-semibold"
              : "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-500/25 font-bold dark:bg-foreground dark:text-background dark:shadow-none"
            : isStudentWorkspace
              ? "text-muted-foreground hover:text-foreground hover:bg-muted/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-white/[0.04]"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
        )}
      >
        <Icon
          className={cn(
            "w-4 h-4 shrink-0 transition-transform group-hover:scale-110",
            active
              ? isStudentWorkspace
                ? "text-white"
                : "text-white dark:text-background"
              : isStudentWorkspace
                ? "text-muted-foreground dark:text-slate-400 group-hover:text-foreground dark:group-hover:text-slate-200"
                : "text-muted-foreground group-hover:text-foreground"
          )}
        />

        {!isCollapsed && (
          <>
            <span className="truncate flex-1">{item.label}</span>
            {renderBadge(badgeSpec, active)}
          </>
        )}

        {isCollapsed && hasVisibleBadge && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-card",
              getCollapsedDotColor(badgeSpec?.variant)
            )}
          />
        )}
      </Link>
    );
  };

  const renderCollapsibleItem = (item: SidebarNavItemConfig) => {
    const children = (item.children || []).filter(
      (child) => !child.roles || child.roles.includes(badgeContext.activeRole)
    );
    if (children.length === 0) return null;

    const Icon = item.icon;
    const hasActiveChild = children.some((child) =>
      isRouteActive(pathname, child.href, child.exact, child.matchPrefixes)
    );
    const collapseKey = item.collapseKey || item.id;
    const isExpanded = hasActiveChild || !collapsedGroups[collapseKey];
    const groupListId = `sidebar-group-${item.id}`;
    const isFlyoutOpen = isCollapsed && openFlyoutId === item.id;

    if (isCollapsed) {
      return (
        <div
          key={item.id}
          className="relative"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-expanded={isFlyoutOpen}
            aria-haspopup="menu"
            aria-label={item.label}
            title={item.label}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setFlyoutCoords({ top: rect.top, left: rect.right + 10 });
              setOpenFlyoutId((prev) => (prev === item.id ? null : item.id));
              hideFloatingTooltip();
            }}
            onMouseEnter={(e) => {
              if (!isFlyoutOpen) showFloatingTooltip(e.currentTarget, item.label);
            }}
            onMouseLeave={hideFloatingTooltip}
            onFocus={(e) => {
              if (!isFlyoutOpen) showFloatingTooltip(e.currentTarget, item.label);
            }}
            onBlur={hideFloatingTooltip}
            className={cn(
              "w-full flex items-center justify-center h-10 rounded-xl text-xs font-semibold transition-all group relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 focus-visible:ring-offset-card",
              hasActiveChild
                ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-500/25 font-bold dark:bg-foreground dark:text-background dark:shadow-none"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
            )}
          >
            <Icon
              className={cn(
                "w-4 h-4 shrink-0 transition-transform group-hover:scale-110",
                hasActiveChild
                  ? "text-white dark:text-background"
                  : "text-muted-foreground group-hover:text-foreground"
              )}
            />
          </button>

          {isFlyoutOpen && flyoutCoords && (
            <div
              role="menu"
              aria-label={item.label}
              style={{ top: flyoutCoords.top, left: flyoutCoords.left }}
              className="fixed z-50 w-52 rounded-2xl bg-card border border-border shadow-2xl p-2 space-y-1 animate-fade-in"
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70">
                {item.label}
              </div>
              {children.map((child) => {
                const ChildIcon = child.icon;
                const childActive = isRouteActive(
                  pathname,
                  child.href,
                  child.exact,
                  child.matchPrefixes
                );
                return (
                  <Link
                    key={child.id}
                    href={child.href}
                    role="menuitem"
                    aria-current={childActive ? "page" : undefined}
                    onClick={() => {
                      setOpenFlyoutId(null);
                      onCloseMobileDrawer();
                    }}
                    className={cn(
                      "flex items-center gap-2.5 px-2.5 h-9 rounded-xl text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      childActive
                        ? "bg-blue-600 text-white font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    )}
                  >
                    <ChildIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{child.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div key={item.id} className="space-y-0.5">
        <button
          type="button"
          onClick={() => toggleGroupCollapse(collapseKey)}
          aria-expanded={isExpanded}
          aria-controls={groupListId}
          className={cn(
            "w-full flex items-center justify-between gap-3 px-3 h-10 rounded-xl text-xs font-semibold transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 focus-visible:ring-offset-card",
            hasActiveChild && !isExpanded
              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Icon
              className={cn(
                "w-4 h-4 shrink-0 transition-transform group-hover:scale-110",
                hasActiveChild
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-muted-foreground group-hover:text-foreground"
              )}
            />
            <span className="truncate">{item.label}</span>
          </div>
          <ChevronRight
            className={cn(
              "w-3.5 h-3.5 text-muted-foreground/70 shrink-0 transition-transform duration-200",
              isExpanded ? "rotate-90" : "rotate-0"
            )}
          />
        </button>

        {isExpanded && (
          <div
            id={groupListId}
            className="ml-4 pl-3 border-l border-border/70 space-y-0.5"
          >
            {children.map((child) => renderLeafLink(child, true))}
          </div>
        )}
      </div>
    );
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between min-h-0">
      {/* Top Section: Brand Header & Collapse Toggle */}
      <div>
        <div
          className={cn(
            "h-16 px-4 flex items-center border-b transition-all",
            isStudentWorkspace
              ? "bg-card dark:bg-[#0a0d16] border-border/80 dark:border-white/[0.06]"
              : "bg-card border-border/80",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link
            href={config.brandHref}
            className="flex items-center gap-2.5 min-w-0 group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white shadow-sm shadow-blue-600/25 shrink-0 group-hover:scale-105 transition-transform">
              <span className="font-black text-xs tracking-tight text-white select-none">
                CS
              </span>
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-bold tracking-tight text-foreground">
                  CommandSkill
                </span>
                {!isStudentWorkspace && (
                  <span className="px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[10px] uppercase tracking-wider mt-0.5 w-max">
                    {config.brandBadge}
                  </span>
                )}
              </div>
            )}
          </Link>

          {!isCollapsed && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors flex lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                title="Close navigation drawer"
                aria-label="Close navigation drawer"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors hidden lg:flex cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {isCollapsed && (
          <div className="hidden lg:flex justify-center pt-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Middle Section: Config-Driven Navigation */}
      <nav
        aria-label={`${config.brandBadge} workspace navigation`}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
      >
        {config.sections.map((section) => {
          const isSectionCollapsed = Boolean(
            section.collapsible && section.collapseKey && collapsedGroups[section.collapseKey]
          );
          const sectionListId = `sidebar-section-${section.id}`;

          return (
            <div key={section.id} className="space-y-1">
              {!isCollapsed && section.label && (
                section.collapsible && section.collapseKey ? (
                  <button
                    type="button"
                    aria-expanded={!isSectionCollapsed}
                    aria-controls={sectionListId}
                    onClick={() => toggleGroupCollapse(section.collapseKey!)}
                    className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70 hover:text-foreground px-3 pt-1 pb-0.5 transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    title={
                      isSectionCollapsed ? `Expand ${section.label}` : `Collapse ${section.label}`
                    }
                  >
                    <span>{section.label}</span>
                    <ChevronRight
                      className={cn(
                        "w-3.5 h-3.5 text-muted-foreground/60 transition-transform duration-200",
                        !isSectionCollapsed ? "rotate-90" : "rotate-0"
                      )}
                    />
                  </button>
                ) : (
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70 px-3 pt-1 pb-0.5">
                    {section.label}
                  </p>
                )
              )}

              {(!isSectionCollapsed || isCollapsed) && (
                <div id={sectionListId} className="space-y-0.5">
                  {section.items.map((item) => {
                    if (item.roles && !item.roles.includes(badgeContext.activeRole)) {
                      return null;
                    }
                    if (item.children && item.children.length > 0) {
                      return renderCollapsibleItem(item);
                    }
                    return renderLeafLink(item, false);
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Compact Single Footer Row + Dropdown Menu */}
      <UserMenu
        config={config}
        isCollapsed={isCollapsed}
        onNavigate={onCloseMobileDrawer}
        onSwitchRole={onSwitchRole}
        onLogout={onLogout}
      />

      {/* Non-clipped Fixed Tooltip for Collapsed Rail */}
      {isCollapsed && tooltip && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="fixed -translate-y-1/2 z-50 pointer-events-none px-2.5 py-1.5 rounded-lg bg-popover text-popover-foreground border border-border shadow-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap animate-fade-in"
        >
          <span>{tooltip.label}</span>
          {tooltip.badge !== undefined && tooltip.badge !== null && tooltip.badge !== 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
              {tooltip.badge}
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Suspense fallback={null}>
        <SidebarSearchTracker onSearchChange={setCurrentSearch} />
      </Suspense>

      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden lg:block h-screen h-[100dvh] sticky top-0 border-r backdrop-blur-md z-40 transition-all duration-200 shrink-0",
          isStudentWorkspace
            ? "bg-card/95 dark:bg-[#0a0d16] border-border/80 dark:border-white/[0.06]"
            : "border-border/80 bg-card/95",
          isCollapsed ? "w-[72px]" : "w-[280px]",
          className
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Student < lg uses Bottom Navigation + More Drawer instead of mobile sidebar) */}
      {isMobileDrawerOpen && !isStudentWorkspace && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileDrawer}
          />
          <aside
            className="relative w-[280px] max-w-[85vw] h-full backdrop-blur-md border-r shadow-2xl z-10 animate-slide-right bg-card/95 border-border"
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}


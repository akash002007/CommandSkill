"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { canAccessStudentFeatures } from "@/lib/student-access-policy";
import { cn } from "@/lib/utils";
import { isRouteActive } from "@/components/shared/sidebar/SidebarShell";
import {
  getStudentBottomNavDestinations,
  getStudentMoreDrawerGroups,
  isStudentMoreButtonActive,
} from "@/components/shared/sidebar/student-mobile-nav";
import { StudentMoreDrawer } from "./StudentMoreDrawer";

function MobileNavSearchTracker({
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

export function StudentMobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { unreadNotificationsCount, applications } = useData();

  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [currentSearch, setCurrentSearch] = useState("");

  // Close drawer automatically on route or query change (including browser back/forward)
  useEffect(() => {
    setIsMoreOpen(false);
  }, [pathname, currentSearch]);

  const activeApplicationsCount = useMemo(
    () =>
      applications.filter((a) => a.status !== "Rejected" && a.status !== "Selected").length,
    [applications]
  );

  const destinations = useMemo(() => getStudentBottomNavDestinations(), []);
  const drawerGroups = useMemo(
    () =>
      getStudentMoreDrawerGroups({
        isStudentVerified: canAccessStudentFeatures(user),
        activeApplicationsCount,
        unreadNotificationsCount,
      }),
    [user, activeApplicationsCount, unreadNotificationsCount]
  );

  const isMoreRouteActive = isStudentMoreButtonActive(pathname, currentSearch);
  const isMoreHighlighted = isMoreOpen || isMoreRouteActive;

  return (
    <>
      <Suspense fallback={null}>
        <MobileNavSearchTracker onSearchChange={setCurrentSearch} />
      </Suspense>

      {/* Fixed Bottom Navigation Bar (< lg only; desktop sidebar unchanged) */}
      <nav
        aria-label="Student bottom navigation"
        data-testid="student-bottom-nav"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 dark:bg-[#0b0e16]/95 backdrop-blur-md border-t border-border/80 dark:border-white/[0.08] px-1 sm:px-2 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 items-stretch max-w-2xl mx-auto">
          {destinations.map((item) => {
            const Icon = item.icon;
            const active =
              !isMoreOpen &&
              isRouteActive(
                pathname,
                item.href,
                item.exact,
                item.matchPrefixes,
                currentSearch
              );

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 min-h-[48px] py-1.5 px-0 min-[360px]:px-0.5 rounded-xl transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  active
                    ? "text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-muted-foreground dark:text-slate-400 hover:text-foreground dark:hover:text-slate-200 font-medium"
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[8.5px] min-[350px]:text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] leading-tight tracking-[-0.025em] min-[360px]:tracking-[-0.01em] sm:tracking-normal whitespace-nowrap max-w-full">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* 5th Tab: More (opens full-height More Drawer) */}
          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            aria-expanded={isMoreOpen}
            aria-haspopup="dialog"
            aria-label="More navigation options"
            data-testid="student-bottom-nav-more"
            className={cn(
              "relative flex flex-col items-center justify-center gap-1 min-h-[48px] py-1.5 px-0 min-[360px]:px-0.5 rounded-xl transition-colors min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
              isMoreHighlighted
                ? "text-blue-600 dark:text-blue-400 font-semibold"
                : "text-muted-foreground dark:text-slate-400 hover:text-foreground dark:hover:text-slate-200 font-medium"
            )}
          >
            {isMoreHighlighted && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400"
              />
            )}
            <div className="relative">
              <MoreHorizontal className="w-5 h-5 shrink-0" />
              {unreadNotificationsCount > 0 && (
                <span
                  aria-label={`${unreadNotificationsCount} unread notifications`}
                  className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-blue-500 ring-2 ring-card dark:ring-[#0b0e16]"
                />
              )}
            </div>
            <span className="text-[8.5px] min-[350px]:text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] leading-tight tracking-[-0.025em] min-[360px]:tracking-[-0.01em] sm:tracking-normal whitespace-nowrap max-w-full">
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Full-Height More Drawer */}
      <StudentMoreDrawer
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        pathname={pathname}
        currentSearch={currentSearch}
        groups={drawerGroups}
      />
    </>
  );
}


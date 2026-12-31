"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, ChevronDown, GraduationCap, Laptop, Menu, Moon, Sun, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme, type Theme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

const sections = [
  { label: "Career DNA", href: "#career-dna-hero" },
  { label: "Experience", href: "#experience" },
  { label: "Features", href: "#features" },
  { label: "Internships", href: "#internships" },
  { label: "Communities", href: "#communities" },
  { label: "Career Paths", href: "#career" },
] as const;

const platformLinks = [sections[1], sections[2], sections[5]];
const mainLinks = [sections[0], sections[3], sections[4]];
const teamLinks = [
  { label: "Recruiters", description: "Find and hire student talent", href: "/signup?role=recruiter", icon: BriefcaseBusiness },
  { label: "Colleges", description: "Access your placement workspace", href: "/login?role=college", icon: GraduationCap },
];
const themeOptions = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
] as const;

type Panel = "platform" | "teams" | "theme" | "mobile";
const focusStyle = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const navLink = cn("inline-flex h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted/70 hover:text-foreground", focusStyle);
const actionLink = cn("inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors", focusStyle);
const panelStyle = "absolute top-full mt-2 rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/10 dark:shadow-black/30";

function dashboardHref(role: UserRole) {
  switch (role.toUpperCase()) {
    case "RECRUITER":
    case "COMPANY_ADMIN": return "/dashboard/recruiter";
    case "COLLEGE_ADMIN":
    case "COLLEGE_PLACEMENT_OFFICER": return "/college/dashboard";
    case "ADMIN":
    case "PLATFORM_ADMIN":
    case "SUPER_ADMIN":
    case "VERIFICATION_OFFICER": return "/admin";
    default: return "/dashboard";
  }
}

export function LandingNav({ standaloneDNA = false }: { standaloneDNA?: boolean }) {
  const sectionHref = (hash: string) => standaloneDNA && hash !== "#career-dna-hero" ? `/${hash}` : hash;
  const { isAuthenticated, role } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setIsScrolled(window.scrollY > 20);
      const marker = (headerRef.current?.firstElementChild?.getBoundingClientRect().height ?? 72) + 32;
      const section = sections.find(({ href }) => {
        const rect = document.getElementById(href.slice(1))?.getBoundingClientRect();
        return rect && rect.top <= marker && rect.bottom > marker;
      });
      setActiveSection(section?.href ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, []);

  useEffect(() => {
    if (!openPanel) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpenPanel(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPanel(null);
        openerRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpointChange = () => setOpenPanel(null);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onBreakpointChange);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onBreakpointChange);
    };
  }, [openPanel]);

  function togglePanel(panel: Panel, event: React.MouseEvent<HTMLButtonElement>) {
    openerRef.current = event.currentTarget;
    setOpenPanel(current => current === panel ? null : panel);
  }

  function closePanel() { setOpenPanel(null); }

  function chooseTheme(value: Theme) {
    setTheme(value);
    closePanel();
    openerRef.current?.focus();
  }

  const ThemeIcon = themeOptions.find(option => option.value === theme)?.icon ?? Laptop;
  const sectionClass = (href: string) => cn(navLink, activeSection === href ? "text-primary" : "text-muted-foreground");
  const primaryClass = cn(actionLink, "bg-primary text-primary-foreground hover:bg-primary-hover gap-2");

  return (
    <header ref={headerRef} className={cn(
      "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-200",
      isScrolled || openPanel ? "border-border bg-background/95 backdrop-blur-md" : "border-transparent bg-background/80 backdrop-blur-sm",
    )}>
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] xl:px-8">
        <Link href="/" aria-label="CommandSkill home" onClick={closePanel} className={cn("flex shrink-0 items-center gap-2.5 rounded-lg", focusStyle)}>
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-extrabold tracking-tight text-primary-foreground sm:h-9 sm:w-9 sm:text-sm">CS</span>
          <span className="text-[15px] font-bold tracking-tight text-foreground sm:text-lg">CommandSkill</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-0.5 lg:flex xl:gap-1.5">
          <a href={sections[0].href} className={sectionClass(sections[0].href)} aria-current={activeSection === sections[0].href ? "location" : undefined} onClick={closePanel}>Career DNA</a>
          <div className="relative">
            <button type="button" aria-expanded={openPanel === "platform"} aria-controls="landing-platform-links" onClick={e => togglePanel("platform", e)} className={cn(navLink, platformLinks.some(link => link.href === activeSection) || openPanel === "platform" ? "text-foreground" : "text-muted-foreground")}>
              Platform <ChevronDown aria-hidden="true" className={cn("h-3.5 w-3.5 transition-transform", openPanel === "platform" && "rotate-180")} />
            </button>
            {openPanel === "platform" && (
              <div id="landing-platform-links" className={cn(panelStyle, "left-0 w-48")}>
                {platformLinks.map(link => <a key={link.href} href={sectionHref(link.href)} aria-current={activeSection === link.href ? "location" : undefined} onClick={closePanel} className={cn("flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted", activeSection === link.href ? "text-primary" : "text-foreground", focusStyle)}>{link.label}</a>)}
              </div>
            )}
          </div>
          {mainLinks.slice(1).map(link => <a key={link.href} href={sectionHref(link.href)} onClick={closePanel} aria-current={activeSection === link.href ? "location" : undefined} className={sectionClass(link.href)}>{link.label}</a>)}
          <div className="relative">
            <button type="button" aria-expanded={openPanel === "teams"} aria-controls="landing-team-links" onClick={e => togglePanel("teams", e)} className={cn(navLink, openPanel === "teams" ? "text-foreground" : "text-muted-foreground")}>
              For teams <ChevronDown aria-hidden="true" className={cn("h-3.5 w-3.5 transition-transform", openPanel === "teams" && "rotate-180")} />
            </button>
            {openPanel === "teams" && (
              <div id="landing-team-links" className={cn(panelStyle, "left-0 w-64")}>
                {teamLinks.map(({ label, description, href, icon: Icon }) => <Link key={href} href={href} onClick={closePanel} className={cn("flex items-start gap-3 rounded-lg p-3 hover:bg-muted", focusStyle)}><Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span><span className="block text-sm font-semibold text-foreground">{label}</span><span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{description}</span></span></Link>)}
              </div>
            )}
          </div>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="relative">
            <button type="button" title="Appearance" aria-label="Appearance" aria-expanded={openPanel === "theme"} aria-controls="landing-theme-options" onClick={e => togglePanel("theme", e)} className={cn("flex h-10 w-10 items-center justify-center rounded-lg border border-border/80 bg-card/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusStyle)}>
              <ThemeIcon aria-hidden="true" className="h-[18px] w-[18px]" />
            </button>
            {openPanel === "theme" && (
              <div id="landing-theme-options" aria-label="Appearance" role="group" className={cn(panelStyle, "right-0 w-40")}>
                {themeOptions.map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={theme === value} onClick={() => chooseTheme(value)} className={cn("flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted", focusStyle)}><Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" /><span className="flex-1">{label}</span>{theme === value && <Check aria-hidden="true" className="h-4 w-4 text-primary" />}</button>)}
              </div>
            )}
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            {isAuthenticated ? <Link href={dashboardHref(role)} className={primaryClass}>Dashboard <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link> : <>
              <Link href="/login" className={cn(actionLink, "px-2.5 text-foreground hover:bg-muted")}>Sign in</Link>
              <Link href="/signup" className={primaryClass}>Join as student <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            </>}
          </div>
          <button type="button" aria-label={openPanel === "mobile" ? "Close navigation" : "Open navigation"} aria-expanded={openPanel === "mobile"} aria-controls="landing-mobile-navigation" onClick={e => togglePanel("mobile", e)} className={cn("flex h-10 w-10 items-center justify-center rounded-lg text-foreground hover:bg-muted lg:hidden", focusStyle)}>
            {openPanel === "mobile" ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {openPanel === "mobile" && (
        <div id="landing-mobile-navigation" className="mx-auto max-h-[calc(100dvh-4rem)] max-w-7xl overflow-y-auto overscroll-contain border-t border-border bg-background px-4 pb-5 pt-3 sm:px-6 lg:hidden">
          <nav aria-label="Mobile navigation" className="grid gap-1">
            {sections.map(link => <a key={link.href} href={sectionHref(link.href)} aria-current={activeSection === link.href ? "location" : undefined} onClick={closePanel} className={cn("flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-muted", activeSection === link.href ? "bg-muted text-primary" : "text-foreground", focusStyle)}>{link.label}</a>)}
          </nav>
          <div className="mt-3 grid gap-1 border-t border-border pt-3">
            {teamLinks.map(({ href, label, description, icon: Icon }) => <Link key={href} href={href} onClick={closePanel} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted", focusStyle)}><Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" /><span><span className="block text-sm font-semibold text-foreground">{label}</span><span className="block text-xs leading-5 text-muted-foreground">{description}</span></span></Link>)}
          </div>
          <div className="mt-3 grid gap-2 border-t border-border pt-4 sm:grid-cols-2">
            {isAuthenticated ? <Link href={dashboardHref(role)} onClick={closePanel} className={primaryClass}>Dashboard <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link> : <>
              <Link href="/login" onClick={closePanel} className={cn(actionLink, "border border-border text-foreground hover:bg-muted")}>Sign in</Link>
              <Link href="/signup" onClick={closePanel} className={primaryClass}>Join as student <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            </>}
          </div>
        </div>
      )}
    </header>
  );
}

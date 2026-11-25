"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ShinyCTA } from "@/components/ui/ShinyCTA";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function LandingNav() {
  const { isAuthenticated, user } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 20;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-3 sm:px-8 py-3 sm:py-3.5",
        isScrolled
          ? "bg-background/85 backdrop-blur-xl border-b border-border/70 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)] dark:shadow-none"
          : "bg-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2.5 group min-w-0 shrink">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-blue-700 to-blue-800 via-blue-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform shrink-0">
            <span className="font-black text-[11px] sm:text-sm tracking-tight text-white select-none">CS</span>
          </div>
          <span className="font-bold text-sm sm:text-lg tracking-tight text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
            CommandSkill
          </span>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center lg:gap-5 xl:gap-8 text-sm font-medium text-muted-foreground whitespace-nowrap">
          <a href="#experience" className="hover:text-foreground transition-colors">
            Experience
          </a>
          <a href="#features" className="hover:text-foreground transition-colors">
            Features
          </a>
          <a href="#internships" className="hover:text-foreground transition-colors">
            Internships
          </a>
          <a href="#communities" className="hover:text-foreground transition-colors">
            Communities
          </a>
          <a href="#career" className="hover:text-foreground transition-colors">
            Career Paths
          </a>
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0">
          <ThemeToggle size="sm" />
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/signup">
                <ShinyCTA className="px-4 xl:px-5 py-2 whitespace-nowrap">
                  Join as Student <ArrowRight className="w-3.5 h-3.5" />
                </ShinyCTA>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-1 sm:gap-2 lg:hidden shrink-0">
          <ThemeToggle size="sm" />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1.5 sm:p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden glass-panel mt-3 rounded-2xl p-5 border border-border flex flex-col gap-4 shadow-xl animate-slide-up">
          <nav className="flex flex-col gap-3 text-sm font-medium">
            <a
              href="#experience"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              Experience
            </a>
            <a
              href="#features"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#internships"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              Internships
            </a>
            <a
              href="#communities"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              Communities
            </a>
            <a
              href="#career"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              Career Paths
            </a>
          </nav>

          <div className="pt-3 border-t border-border flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Appearance</span>
            <ThemeToggle showLabels size="sm" />
          </div>

          <div className="pt-1 border-t border-border flex flex-col gap-2.5">
            {isAuthenticated ? (
              <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full justify-center">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full justify-center">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)}>
                  <ShinyCTA className="w-full">
                    Join as Student
                  </ShinyCTA>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

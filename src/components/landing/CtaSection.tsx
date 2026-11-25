"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ShinyCTA } from "@/components/ui/ShinyCTA";

export function CtaSection() {
  return (
    <section className="py-20 sm:py-28 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="relative rounded-3xl p-8 sm:p-14 bg-gradient-to-br from-blue-600/[0.06] via-card to-cyan-500/[0.04] dark:from-blue-700 dark:via-card dark:to-blue-900/20 border border-blue-500/25 dark:border-blue-500/30 shadow-[0_16px_40px_-12px_rgba(37,99,235,0.08)] dark:shadow-2xl text-center flex flex-col items-center overflow-hidden">
          {/* Ambient Glow */}
          <div aria-hidden="true" className="absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-96 h-48 bg-blue-500/[0.12] dark:bg-blue-500/20 blur-[100px] rounded-full pointer-events-none -z-10" />

          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center mb-6">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground max-w-2xl leading-tight">
            Ready To Accelerate Your Student Tech Career?
          </h2>

          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-xl">
            Join thousands of university students discovering high-impact internships, building projects, and connecting with peers today.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Link href="/signup" className="w-full sm:w-auto">
              <ShinyCTA
                className="w-full sm:w-auto text-base shadow-xl shadow-blue-600/30"
              >
                Create Free Account <ArrowRight className="w-4 h-4" />
              </ShinyCTA>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-13 px-7 text-base">
                Sign In to Workspace
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>100% Free for Students • No credit card required</span>
          </div>
        </div>
      </div>
    </section>
  );
}

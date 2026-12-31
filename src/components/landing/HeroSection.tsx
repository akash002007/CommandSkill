import Link from "next/link";
import { ArrowDown, ArrowRight, BriefcaseBusiness, Fingerprint, UsersRound } from "lucide-react";
import { ProductPreview } from "./ProductPreview";

const pillars = [
  { label: "Evidence-backed profiles", icon: Fingerprint },
  { label: "Internship discovery", icon: BriefcaseBusiness },
  { label: "Student communities", icon: UsersRound },
];

export function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-background pt-[112px] pb-14 sm:pt-32 sm:pb-16 lg:pt-[124px] lg:pb-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_35%,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_80%_35%,rgba(59,130,246,0.10),transparent_60%)]"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 xl:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8 xl:gap-12">
          <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
            <p className="mb-5 text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400 sm:text-sm">
              The career platform for university students
            </p>
            <h1 id="hero-heading" className="text-[clamp(2.125rem,5.5vw,4rem)] font-extrabold leading-[1.12] tracking-tight text-foreground lg:text-[clamp(2.5rem,4vw,3.75rem)]">
              Build your career.{" "}
              <span className="block text-blue-700 dark:text-blue-400">Prove your skills.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-[1.75] text-muted-foreground sm:text-lg lg:mx-0">
              Turn your projects and skills into an evidence-backed Career DNA profile. Find relevant internships, track your applications and connect with other student builders.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/signup" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                Join as student <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </Link>
              <a href="#career-dna-hero" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border bg-card/60 px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                Explore Career DNA <ArrowDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              </a>
            </div>
          </div>
          <ProductPreview />
        </div>
        <ul aria-label="Platform capabilities" className="mt-9 grid gap-4 border-t border-border pt-5 sm:mt-10 sm:grid-cols-3 sm:gap-3">
          {pillars.map(({ label, icon: Icon }) => (
            <li key={label} className="flex items-center justify-center gap-2.5 text-sm font-medium text-muted-foreground sm:justify-start lg:justify-center">
              <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-blue-700 dark:text-blue-400" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

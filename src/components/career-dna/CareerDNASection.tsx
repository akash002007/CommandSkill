"use client";

import { ChevronDown, Dna } from "lucide-react";
import { CareerDNAVisualization } from "./CareerDNAVisualization";
import { CareerDNACTA } from "./CareerDNACTA";

const explanations = [
  {
    title: "What counts as evidence?",
    body: "Connect GitHub to bring in public repositories. Languages, frameworks, documentation and project structure help show how you used a skill.",
  },
  {
    title: "What does the score mean?",
    body: "The Career Score summarizes your profile on a 100-point scale. It combines project and skill evidence with your résumé, education and experience. It can change as you add work.",
  },
  {
    title: "How does it help recruiters?",
    body: "A résumé might list React. Your profile can show the project where you used it and the feature you built, giving a recruiter a starting point for an interview.",
  },
];

export function CareerDNASection({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  return (
    <section
      id="career-dna-hero"
      aria-labelledby="career-dna-heading"
      className="scroll-mt-[72px] border-y border-border bg-slate-100/60 py-12 dark:bg-[#0c0f17] sm:py-16 lg:py-[72px]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 xl:px-8">
        <div className="mb-7 flex items-end justify-between gap-6 sm:mb-9">
          <div>
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400">
              <Dna aria-hidden="true" className="h-5 w-5" /> Career DNA
            </p>
            <Heading id="career-dna-heading" className="text-balance text-[clamp(1.9rem,3.25vw,2.875rem)] font-extrabold leading-[1.13] tracking-[-0.04em]">
              What do your projects say about you?
            </Heading>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[17px]">
              Career DNA connects the skills on your profile to the code you’ve written and shows you what to work on next.
            </p>
          </div>
          <div className="hidden shrink-0 lg:block"><CareerDNACTA /></div>
        </div>
        <CareerDNAVisualization />
        <div className="mt-5 lg:hidden"><CareerDNACTA /></div>
        <details className="group mt-3 sm:mt-4">
          <summary className="flex min-h-12 w-fit cursor-pointer list-none items-center gap-2 rounded-md text-sm font-semibold text-slate-700 outline-offset-4 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-slate-300 dark:hover:text-blue-300 [&::-webkit-details-marker]:hidden">
            How Career DNA works
            <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" />
          </summary>
          <div className="mt-2 grid gap-6 border-t border-border pt-6 md:grid-cols-3 md:gap-10">
            {explanations.map(({ title, body }) => (
              <div key={title}>
                <h3 className="text-base font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}

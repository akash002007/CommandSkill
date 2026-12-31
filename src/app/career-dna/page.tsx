import type { Metadata } from "next";
import { LandingNav } from "@/components/landing/LandingNav";
import { CareerDNASection } from "@/components/career-dna/CareerDNASection";
import { Footer } from "@/components/landing/Footer";

export const metadata: Metadata = {
  title: "Career DNA — CommandSkill",
  description:
    "Explore an example Career DNA profile and see how projects demonstrate skills and guide your next steps.",
};

export default function CareerDNAPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <LandingNav standaloneDNA />
      <main className="flex-1 pt-16 lg:pt-[72px]">
        <CareerDNASection standalone />
      </main>
      <Footer />
    </div>
  );
}

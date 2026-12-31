import dynamic from "next/dynamic";
import { LandingNav } from "@/components/landing/LandingNav";
import { HeroSection } from "@/components/landing/HeroSection";

const CareerDNASection = dynamic(
  () => import("@/components/career-dna/CareerDNASection").then((m) => m.CareerDNASection),
  { loading: () => <section className="py-20 min-h-[420px]" aria-hidden="true" /> }
);

const GSAPBentoShowcase = dynamic(
  () => import("@/components/animations/GSAPBentoShowcase").then((m) => m.GSAPBentoShowcase),
  { loading: () => <section className="py-20 min-h-[520px]" aria-hidden="true" /> }
);

const FeaturesGrid = dynamic(
  () => import("@/components/landing/FeaturesGrid").then((m) => m.FeaturesGrid),
  { loading: () => <section className="py-20 min-h-[400px]" aria-hidden="true" /> }
);

const InternshipSpotlight = dynamic(
  () => import("@/components/landing/InternshipSpotlight").then((m) => m.InternshipSpotlight),
  { loading: () => <section className="py-20 min-h-[380px]" aria-hidden="true" /> }
);

const CommunityShowcase = dynamic(
  () => import("@/components/landing/CommunityShowcase").then((m) => m.CommunityShowcase),
  { loading: () => <section className="py-20 min-h-[380px]" aria-hidden="true" /> }
);

const CareerDevSection = dynamic(
  () => import("@/components/landing/CareerDevSection").then((m) => m.CareerDevSection),
  { loading: () => <section className="py-20 min-h-[360px]" aria-hidden="true" /> }
);

const CtaSection = dynamic(
  () => import("@/components/landing/CtaSection").then((m) => m.CtaSection)
);

const Footer = dynamic(
  () => import("@/components/landing/Footer").then((m) => m.Footer)
);

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <LandingNav />
      <main className="landing-content flex-1">
        <HeroSection />
        <CareerDNASection />
        <GSAPBentoShowcase />
        <FeaturesGrid />
        <InternshipSpotlight />
        <CommunityShowcase />
        <CareerDevSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}

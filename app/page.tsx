import type { Metadata } from "next";
import { AboutSection } from "@/components/about/about-section";
import { HeroLoader } from "@/components/hero/hero-loader";
import { PhotographPortfolio } from "@/components/portfolio/photograph-portfolio";

export const metadata: Metadata = {
  title: "Chris Tan — Photographer",
  description:
    "Singapore photographer Chris Tan captures architecture and the beautiful moments of life.",
};

export default function Home() {
  return (
    <main>
      <HeroLoader />
      <AboutSection />
      <PhotographPortfolio />
    </main>
  );
}

import type { Metadata } from "next";
import { HeroLoader } from "@/components/hero/hero-loader";

export const metadata: Metadata = {
  title: "Atelier 08 — Independent photographer",
  description:
    "Portrait, editorial and documentary photography shaped by light, movement and human connection.",
};

export default function Home() {
  return (
    <main>
      <HeroLoader />
    </main>
  );
}

"use client";

import dynamic from "next/dynamic";

const InteractivePhotographerHero = dynamic(
  () =>
    import("@/components/ui/interactive-photographer-hero").then(
      (module) => module.InteractivePhotographerHero,
    ),
  {
    ssr: false,
    loading: () => (
      <section className="photographer-hero" aria-label="Loading photography studio">
        <div className="photographer-hero__frame hero-shell-loading">
          <p>Preparing the studio</p>
        </div>
      </section>
    ),
  },
);

export function HeroLoader() {
  return <InteractivePhotographerHero />;
}

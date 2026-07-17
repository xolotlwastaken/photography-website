"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, Move } from "lucide-react";

export const heroContent = {
  eyebrow: "Singapore / Worldwide",
  title: "Atelier 08",
  primaryAction: "Enter the work",
};

const navItems = ["Work", "About", "Contact"];

type HeroInterfaceProps = {
  dragging: boolean;
  interacted: boolean;
  onReact: () => void;
};

const ease = [0.16, 1, 0.3, 1] as const;

export function HeroInterface({ dragging, interacted, onReact }: HeroInterfaceProps) {
  const reducedMotion = useReducedMotion();
  const initial = reducedMotion ? false : { opacity: 0, y: 18 };

  const scrollToWork = () => {
    const work = document.querySelector("#work");
    work?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  return (
    <div className="hero-interface pointer-events-none">
      <motion.nav
        aria-label="Primary navigation"
        className="hero-nav pointer-events-auto"
        initial={initial}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease }}
      >
        <a href="#" className="hero-wordmark" aria-label="Atelier No. 8, home">
          A<span>⁄</span>08
        </a>
        <div className="hero-nav__links">
          {navItems.map((item) => (
            <a key={item} href={`#${item.toLowerCase()}`}>
              {item}
            </a>
          ))}
        </div>
        <span className="hero-nav__index">Selected stories</span>
      </motion.nav>

      <div className="hero-copy">
        <motion.p
          className="hero-eyebrow"
          initial={initial}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease }}
        >
          {heroContent.eyebrow}
        </motion.p>

        <h1 id="hero-title" className="hero-title" aria-label={heroContent.title}>
          <motion.span
            initial={reducedMotion ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 1.05, delay: 0.08, ease }}
          >
            Atelier
          </motion.span>
          <motion.span className="hero-title__second" initial={reducedMotion ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.05, delay: 0.18, ease }}>
            08
          </motion.span>
        </h1>

        <motion.div
          className="hero-actions pointer-events-auto"
          initial={initial}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.42, ease }}
        >
          <button className="hero-primary-action" type="button" onClick={scrollToWork}>
            {heroContent.primaryAction}
            <span>
              <ArrowDownRight aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      </div>

      <motion.div
        className="hero-interaction pointer-events-auto"
        animate={{ opacity: interacted ? 0 : 1, y: interacted ? 8 : 0 }}
        transition={{ duration: 0.5, ease }}
        aria-hidden={interacted}
      >
        <Move aria-hidden="true" />
        <span>{dragging ? "Release" : "Move the photographer"}</span>
      </motion.div>
    </div>
  );
}

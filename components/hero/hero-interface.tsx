"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import {
  TIME_OF_DAY_LABELS,
  TIME_OF_DAY_OPTIONS,
  type TimeOfDay,
} from "./time-of-day";

export const heroContent = {
  title: "Christopher Tan",
  primaryAction: "Read about SL Tan",
};

const navItems = [
  { label: "About", href: "#about" },
  { label: "Works", href: "#architecture" },
  { label: "Contact", href: "mailto:hello@christophertan.photo" },
];

type HeroInterfaceProps = {
  dragging: boolean;
  interacted: boolean;
  onReact: () => void;
  timeOfDay: TimeOfDay;
  onTimeOfDayChange: (time: TimeOfDay) => void;
};

const ease = [0.16, 1, 0.3, 1] as const;

export function HeroInterface({
  dragging,
  onReact,
  timeOfDay,
  onTimeOfDayChange,
}: HeroInterfaceProps) {
  const reducedMotion = useReducedMotion();
  const initial = reducedMotion ? false : { opacity: 0, y: 18 };

  const scrollToWork = () => {
    const about = document.querySelector("#about");
    about?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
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
        <div className="hero-nav__links">
          {navItems.map((item) => (
            <a key={item.label} href={item.href}>
              {item.label}
            </a>
          ))}
        </div>
      </motion.nav>

      <motion.div
        className="hero-time-selector pointer-events-auto"
        role="group"
        aria-label="Scene lighting"
        initial={initial}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2, ease }}
      >
        {TIME_OF_DAY_OPTIONS.map((time) => (
          <button
            key={time}
            type="button"
            aria-pressed={timeOfDay === time}
            className={timeOfDay === time ? "is-active" : undefined}
            onClick={() => onTimeOfDayChange(time)}
          >
            <span aria-hidden="true" />
            {TIME_OF_DAY_LABELS[time]}
          </button>
        ))}
      </motion.div>

      <div className="hero-copy">
        <h1 id="hero-title" className="hero-title" aria-label={heroContent.title}>
          <motion.span
            initial={reducedMotion ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 1.05, delay: 0.08, ease }}
          >
            SL Tan<sup className="hero-title__surname"></sup>
          </motion.span>
        </h1>
      </div>

      <motion.aside
        className="hero-story"
        initial={initial}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.32, ease }}
      >
        <p>
          Christopher Tan is an avid photographer from Singapore. He loves
          photographing architecture and capturing the truly beautiful moments
          of life.
        </p>
        <motion.div
          className="hero-actions pointer-events-auto"
          initial={initial}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.42, ease }}
        >
          <button className="hero-primary-action" type="button" onClick={scrollToWork}>
            {heroContent.primaryAction}
            <span>
              <ArrowRight aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      </motion.aside>

      <motion.button
        type="button"
        className="hero-interaction pointer-events-auto"
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        onClick={onReact}
        aria-label="Trigger a photographer reaction"
      >
        {/* <span>{dragging ? "Release to drop" : "Drag · Shift or scroll for depth"}</span> */}
        <ChevronDown aria-hidden="true" />
      </motion.button>
    </div>
  );
}

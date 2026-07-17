"use client";

import dynamic from "next/dynamic";
import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useState } from "react";
import { CameraFlash } from "@/components/hero/camera-flash";
import { HeroFallback } from "@/components/hero/hero-fallback";
import { HeroInterface } from "@/components/hero/hero-interface";
import { TIME_OF_DAY_OPTIONS, type TimeOfDay } from "@/components/hero/time-of-day";

const PhotographerScene = dynamic(() => import("@/components/hero/photographer-scene"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV === "development") {
      console.warn("The interactive studio could not initialize.", error, info);
    }
  }

  render() {
    if (this.state.failed) {
      return <HeroFallback message="Interactive studio unavailable — the story remains" />;
    }
    return this.props.children;
  }
}

function canUseWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function InteractivePhotographerHero() {
  const [reactionSignal, setReactionSignal] = useState(0);
  const [flashSignal, setFlashSignal] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("evening");

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    const frame = window.requestAnimationFrame(() => {
      setWebglReady(canUseWebGL());
      update();
    });
    media.addEventListener("change", update);
    return () => {
      window.cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimeOfDay((current) => {
        const index = TIME_OF_DAY_OPTIONS.indexOf(current);
        return TIME_OF_DAY_OPTIONS[(index + 1) % TIME_OF_DAY_OPTIONS.length];
      });
    }, 30_000);

    return () => window.clearTimeout(timer);
  }, [timeOfDay]);

  const react = useCallback(() => {
    setInteracted(true);
    setReactionSignal((value) => value + 1);
  }, []);

  const flash = useCallback(() => {
    setFlashSignal((value) => value + 1);
  }, []);

  return (
    <section className="photographer-hero" data-time={timeOfDay} aria-labelledby="hero-title">
      <div className="photographer-hero__frame">
        <div className="photographer-hero__scene" style={{ touchAction: dragging ? "none" : "pan-y" }}>
          {webglReady === null ? (
            <HeroFallback />
          ) : webglReady ? (
            <SceneErrorBoundary>
              <PhotographerScene
                reactionSignal={reactionSignal}
                flashSignal={flashSignal}
                reducedMotion={reducedMotion}
                timeOfDay={timeOfDay}
                onFlash={flash}
                onInteraction={() => setInteracted(true)}
                onDraggingChange={(value) => {
                  setDragging(value);
                  if (value) setInteracted(true);
                }}
              />
            </SceneErrorBoundary>
          ) : (
            <HeroFallback message="A quiet studio, waiting in still light" />
          )}
        </div>
        <div className="photographer-hero__vignette" aria-hidden="true" />
        <CameraFlash signal={flashSignal} />
        <HeroInterface
          dragging={dragging}
          interacted={interacted}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          onReact={react}
        />
      </div>
    </section>
  );
}

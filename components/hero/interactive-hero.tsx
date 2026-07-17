"use client";

import { useMotionValue, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { CameraFlash } from "./camera-flash";
import { HeroInterface } from "./hero-interface";
import { HeroWorld } from "./hero-world";

export function InteractiveHero() {
  const reducedMotion = Boolean(useReducedMotion());
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const [flashSignal, setFlashSignal] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      pointerX.set(0);
      pointerY.set(0);
    }
  }, [pointerX, pointerY, reducedMotion]);

  const updatePointer = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const mobileFactor = window.innerWidth < 640 ? 0.25 : window.innerWidth < 900 ? 0.55 : 1;
    pointerX.set(((event.clientX - rect.left) / rect.width - 0.5) * 14 * mobileFactor);
    pointerY.set(((event.clientY - rect.top) / rect.height - 0.5) * 10 * mobileFactor);
  }, [pointerX, pointerY, reducedMotion]);

  return (
    <section className="photographer-hero" aria-labelledby="hero-title" onPointerMove={updatePointer} onPointerLeave={() => { pointerX.set(0); pointerY.set(0); }}>
      <div className="photographer-hero__frame">
        <HeroWorld
          pointerX={pointerX}
          pointerY={pointerY}
          reducedMotion={reducedMotion}
          onFlash={() => setFlashSignal((value) => value + 1)}
          onInteraction={() => setInteracted(true)}
          onDraggingChange={setDragging}
        />
        <CameraFlash signal={flashSignal} />
        <HeroInterface dragging={dragging} interacted={interacted} onReact={() => undefined} />
      </div>
    </section>
  );
}

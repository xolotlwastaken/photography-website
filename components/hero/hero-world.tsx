"use client";

import { motion, useSpring, type MotionValue } from "framer-motion";
import { DraggablePhotographer } from "./draggable-photographer";

type HeroWorldProps = {
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reducedMotion: boolean;
  onFlash: () => void;
  onInteraction: () => void;
  onDraggingChange: (dragging: boolean) => void;
};

function Layer({ className, x, y, depth, children }: { className: string; x: MotionValue<number>; y: MotionValue<number>; depth: number; children: React.ReactNode }) {
  const springX = useSpring(x, { stiffness: 42, damping: 24, mass: 1.2 });
  const springY = useSpring(y, { stiffness: 42, damping: 24, mass: 1.2 });
  return <motion.div className={className} style={{ x: springX, y: springY, scale: 1 + depth * 0.003 }}>{children}</motion.div>;
}

export function HeroWorld(props: HeroWorldProps) {
  const { pointerX, pointerY, reducedMotion } = props;
  return (
    <div className="hero-world" aria-label="Cinematic floating island above sunset clouds" role="img">
      <Layer className="hero-layer hero-layer--sky" x={pointerX} y={pointerY} depth={-0.35}>
        <picture><source media="(max-width: 640px)" srcSet="/hero/sky-mobile.webp" /><img src="/hero/sky.webp" alt="" /></picture>
      </Layer>
      <Layer className="hero-layer hero-layer--distant" x={pointerX} y={pointerY} depth={0.65}>
        <img src="/hero/distant-clouds.webp" alt="" />
      </Layer>
      <div className="hero-world__atmosphere" aria-hidden="true" />
      <Layer className="hero-layer hero-layer--island" x={pointerX} y={pointerY} depth={1.2}>
        <picture><source media="(max-width: 640px)" srcSet="/hero/island-mobile.webp" /><img src="/hero/island.webp" alt="" /></picture>
      </Layer>
      <DraggablePhotographer {...props} />
      <Layer className="hero-layer hero-layer--foreground" x={pointerX} y={pointerY} depth={2.4}>
        <img src="/hero/foreground.webp" alt="" />
      </Layer>
      <div className="hero-world__finish" aria-hidden="true" />
      {reducedMotion && <span className="sr-only">Motion is reduced.</span>}
    </div>
  );
}

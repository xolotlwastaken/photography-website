"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function CameraFlash({ signal }: { signal: number }) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {signal > 0 && (
        <motion.div
          key={signal}
          className="hero-camera-wash"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: reducedMotion ? 0.08 : [0, 0.2, 0.05, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.34, times: [0, 0.08, 0.34, 1] }}
        />
      )}
    </AnimatePresence>
  );
}

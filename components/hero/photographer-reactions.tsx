"use client";

import { useEffect, useRef, useState } from "react";

export type PhotographerReaction = "idle" | "wave" | "surprised" | "photo" | "look" | "picked-up" | "land";

const clipSources: Partial<Record<PhotographerReaction, string>> = {
  idle: "/hero/photographer-idle.webm",
  wave: "/hero/photographer-wave.webm",
  surprised: "/hero/photographer-surprised.webm",
  photo: "/hero/photographer-photo.webm",
  "picked-up": "/hero/photographer-picked-up.webm",
  land: "/hero/photographer-land.webm",
};

type PhotographerReactionsProps = {
  reaction: PhotographerReaction;
  reducedMotion: boolean;
  onReactionEnd: () => void;
};

export function PhotographerReactions({ reaction, reducedMotion, onReactionEnd }: PhotographerReactionsProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const source = clipSources[reaction];

  useEffect(() => {
    setVideoReady(false);
    if (!source || reducedMotion || !video.current) return;
    video.current.load();
    void video.current.play().catch(() => setVideoReady(false));
  }, [reaction, reducedMotion, source]);

  return (
    <div className="photographer-media" data-reaction={reaction}>
      <picture className="photographer-media__fallback">
        <source srcSet="/hero/photographer-idle.webp" type="image/webp" />
        <img src="/hero/photographer-idle.png" alt="" draggable={false} />
      </picture>
      {!reducedMotion && source && (
        <video
          ref={video}
          className="photographer-media__video"
          data-ready={videoReady}
          muted
          playsInline
          loop={reaction === "idle"}
          preload={reaction === "idle" ? "auto" : "metadata"}
          onCanPlay={() => setVideoReady(true)}
          onEnded={onReactionEnd}
          onError={() => setVideoReady(false)}
          aria-hidden="true"
        >
          <source src={source} type="video/webm; codecs=vp9" />
        </video>
      )}
    </div>
  );
}

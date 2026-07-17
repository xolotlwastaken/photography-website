import { Aperture } from "lucide-react";

export function HeroFallback({ message = "Preparing the studio" }: { message?: string }) {
  return (
    <div className="hero-fallback" role="status" aria-live="polite">
      <div className="hero-fallback__halo" />
      <div className="hero-fallback__figure" aria-hidden="true">
        <span />
        <span />
      </div>
      <p>
        <Aperture aria-hidden="true" />
        {message}
      </p>
    </div>
  );
}

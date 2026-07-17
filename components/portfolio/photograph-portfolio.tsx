"use client";

import { useEffect, useState } from "react";
import {
  DraggableContainer,
  GridBody,
  GridItem,
} from "@/components/ui/infinite-drag-scroll";

const images = [
  ["Three nights with the moon", "/photographs/01-moon-nights.jpg"],
  ["Arrived at the iconic location", "/photographs/02-arrived-iconic-location.jpg"],
  ["Ballet formation and the kiddos", "/photographs/03-ballet-formation-kiddos-1.jpg"],
  ["Ballet formation and the kiddos", "/photographs/04-ballet-formation-kiddos-2.jpg"],
  ["Boating through", "/photographs/05-boating-through.jpg"],
  ["Colour", "/photographs/06-colour.jpg"],
  ["Cruise ship or lion mane", "/photographs/07-cruise-ship-lion-mane.jpg"],
  ["Double the decorations, double the happiness", "/photographs/08-double-decorations.jpg"],
  ["Finding a new perspective in life", "/photographs/09-new-perspective.jpg"],
  ["From above", "/photographs/10-from-above.jpg"],
  ["Glass vision", "/photographs/11-glass-vision.jpg"],
  ["Happy National Day", "/photographs/12-happy-national-day.jpg"],
  ["Let’s take a bus or cycle", "/photographs/13-bus-or-cycle.jpg"],
  ["Lines", "/photographs/14-lines.jpg"],
  ["Look for the sign", "/photographs/15-look-for-the-sign.jpg"],
  ["Meet 蛋挞", "/photographs/16-meet-dan-ta.jpg"],
  ["My love", "/photographs/17-my-love.jpg"],
  ["Pray in our darkest hour", "/photographs/18-pray-darkest-hour.jpg"],
  ["Rainbow delivery", "/photographs/19-rainbow-delivery.jpg"],
  ["Red Lions free-fall display", "/photographs/20-red-lions.jpg"],
  ["Shibuya crossing", "/photographs/21-shibuya-crossing.jpg"],
  ["Something passes by while composing the shot", "/photographs/22-something-passes-by.jpg"],
  ["Sometimes the right moment finds us", "/photographs/23-right-moment.jpg"],
  ["Spinning the wheel of fun", "/photographs/24-spinning-wheel-fun.jpg"],
  ["Splash fun", "/photographs/25-splash-fun.jpg"],
  ["Upside down world", "/photographs/26-upside-down-world.jpg"],
  ["View from Shibuya Sky", "/photographs/27-shibuya-sky.jpg"],
  ["Walking into the rainbow", "/photographs/28-walking-rainbow.jpg"],
  ["What others see may be different", "/photographs/29-different-perspective.jpg"],
] as const;

export function PhotographPortfolio() {
  const [selectedPhoto, setSelectedPhoto] = useState<(typeof images)[number] | null>(null);

  useEffect(() => {
    if (!selectedPhoto) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPhoto(null);
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedPhoto]);

  return (
    <section id="architecture" className="portfolio-section" aria-labelledby="portfolio-title">
      <div className="portfolio-section__intro">
        <p className="portfolio-section__eyebrow">Selected photographs</p>
        <h2 id="portfolio-title">Architecture, atmosphere, and the life around them.</h2>
        <p className="portfolio-section__hint">Drag to explore · click a photograph to expand</p>
      </div>
      <div className="portfolio-section__canvas">
        <DraggableContainer variant="masonry">
          <GridBody>
            {images.map(([alt, src], index) => (
              <GridItem key={`${src}-${index}`} className="relative w-36 self-start md:w-64">
                <button
                  type="button"
                  className="portfolio-photo"
                  aria-label={`Expand ${alt}`}
                  onClick={() => setSelectedPhoto([alt, src] as (typeof images)[number])}
                >
                  <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    draggable={false}
                    className="pointer-events-none block h-auto w-full object-contain"
                  />
                  <span className="portfolio-photo__hint" aria-hidden="true">
                    View
                  </span>
                </button>
              </GridItem>
            ))}
          </GridBody>
        </DraggableContainer>
      </div>

      {selectedPhoto ? (
        <div
          className="portfolio-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto[0]}
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="portfolio-lightbox__panel" onClick={(event) => event.stopPropagation()}>
            <div className="portfolio-lightbox__header">
              <p>{selectedPhoto[0]}</p>
              <button
                type="button"
                className="portfolio-lightbox__close"
                aria-label="Close photograph"
                onClick={() => setSelectedPhoto(null)}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <img className="portfolio-lightbox__image" src={selectedPhoto[1]} alt={selectedPhoto[0]} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

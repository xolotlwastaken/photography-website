import { ImageTrail, type ImageTrailImage } from "@/components/ui/image-trail";

const aboutTrailImages: ImageTrailImage[] = [
  { src: "/photographs/06-colour.jpg", alt: "Colour" },
  { src: "/photographs/10-from-above.jpg", alt: "From above" },
  { src: "/photographs/14-lines.jpg", alt: "Lines" },
  { src: "/photographs/21-shibuya-crossing.jpg", alt: "Shibuya crossing" },
  { src: "/photographs/28-walking-rainbow.jpg", alt: "Walking into the rainbow" },
  { src: "/photographs/29-different-perspective.jpg", alt: "A different perspective" },
];

export function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-title">
      <ImageTrail
        className="about-section__trail"
        images={aboutTrailImages}
        spacing={58}
        duration={900}
        imageSize={118}
        cornerRadius={4}
        fadeInDuration={0.28}
        fadeOutDuration={0.45}
        fadeOutBlur={7}
        maxTrailImages={9}
        magneticEffect
        magneticRadius={130}
        magneticStrength={0.22}
        touchEnabled={false}
      >
        <div className="about-section__inner">
          <div className="about-section__masthead">
            <p className="about-section__eyebrow">About SL Tan</p>
            <p className="about-section__place">Singapore / Architecture / Life</p>
          </div>

          <div className="about-section__grid">
            <h2 id="about-title">
              Looking closely at the places and moments that stay with us.
            </h2>

            <div className="about-section__copy">
              <p className="about-section__lead">
                Christopher Tan is an avid photographer from Singapore. He loves
                photographing architecture and capturing the truly beautiful
                moments of life.
              </p>
              <p>
                His practice begins with attention: the quiet geometry of a
                building, the warmth of a passing light, and the small details
                that make an ordinary scene feel lasting.
              </p>
              <a href="mailto:hello@christophertan.photo" className="about-section__link">
                Start a conversation <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="about-section__footer" aria-label="Photography focus">
            <span>Built around light</span>
            <span>Framed in Singapore</span>
            <span>Made for the moments between</span>
          </div>
        </div>
      </ImageTrail>
    </section>
  );
}

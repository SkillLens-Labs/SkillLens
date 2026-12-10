
import React, { useEffect, useRef, useState } from "react";

interface AboutUsProps {
  imageSrc?: string;
}

const AboutUs: React.FC<AboutUsProps> = ({
  imageSrc = "/AboutUs.png",
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <style>{`
        .sl-about {
          --raspberry: #D94F83;
          --forest: #244B3D;
          --ink: #292323;

          position: relative;
          width: 100%;
          overflow: hidden;
          isolation: isolate;
          background: #FFE94F;
          font-family: inherit;
        }

        .sl-about *,
        .sl-about *::before,
        .sl-about *::after {
          box-sizing: border-box;
        }

        /* IMAGE - NEVER CROP */

        .sl-about__image-layer {
          position: relative;
          width: 100%;
          line-height: 0;
          z-index: -2;
        }

        .sl-about__image {
          display: block;
          width: 100%;
          height: auto;
          max-width: 100%;
          object-fit: contain;
          object-position: center;
        }

        /* TEXT READABILITY OVERLAY */

        .sl-about__overlay {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;

          background: linear-gradient(
            90deg,
            rgba(255, 233, 79, 0.97) 0%,
            rgba(255, 233, 79, 0.88) 28%,
            rgba(255, 233, 79, 0.48) 43%,
            rgba(255, 233, 79, 0.04) 60%,
            transparent 100%
          );
        }

        /* CONTENT */

        .sl-about__content {
          position: absolute;
          top: 50%;
          left: 6%;
          transform: translateY(-50%);
          width: 37%;
          max-width: 530px;
          z-index: 2;

          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        /* EYEBROW */

        .sl-about__eyebrow {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 22px;

          font-family: inherit;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 3px;
          color: var(--forest);
        }

        .sl-about__line {
          width: 34px;
          height: 3px;
          border-radius: 10px;
          background: var(--raspberry);
        }

        /* HEADING */

        .sl-about__heading {
          margin: 0;
          font-family: inherit;
          font-size: clamp(34px, 4.1vw, 64px);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.045em;
          color: var(--ink);
        }

        .sl-about__highlight {
          color: var(--raspberry);
        }

        /* DESCRIPTION */

        .sl-about__description {
          max-width: 490px;
          margin-top: 23px;

          font-family: inherit;
          font-size: clamp(11px, 1.02vw, 15px);
          font-weight: 500;
          line-height: 1.75;
          color: var(--ink);
        }

        .sl-about__description p {
          margin: 0 0 12px;
        }

        /* FINAL STATEMENT */

        .sl-about__statement {
          margin-top: 12px;
          padding: 3px 0 3px 16px;

          border-left: 4px solid var(--raspberry);

          font-family: inherit;
          font-size: clamp(13px, 1.15vw, 17px);
          font-weight: 800;
          line-height: 1.5;
          color: var(--forest);
        }

        /* REVEAL */

        .sl-about__reveal {
          opacity: 0;
          transform: translateY(20px);

          transition:
            opacity 750ms ease,
            transform 750ms cubic-bezier(.2,.7,.2,1);
        }

        .sl-about--visible .sl-about__reveal {
          opacity: 1;
          transform: translateY(0);
        }

        .sl-about--visible .sl-about__eyebrow {
          transition-delay: 100ms;
        }

        .sl-about--visible .sl-about__heading {
          transition-delay: 200ms;
        }

        .sl-about--visible .sl-about__description {
          transition-delay: 350ms;
        }

        .sl-about--visible .sl-about__statement {
          transition-delay: 500ms;
        }

        /* TABLET */

        @media (min-width: 701px) and (max-width: 1100px) {
          .sl-about__content {
            left: 5%;
            width: 39%;
          }

          .sl-about__heading {
            font-size: clamp(32px, 4.2vw, 46px);
          }

          .sl-about__description {
            font-size: 11px;
            line-height: 1.6;
            margin-top: 15px;
          }

          .sl-about__description p {
            margin-bottom: 8px;
          }

          .sl-about__eyebrow {
            margin-bottom: 14px;
          }

          .sl-about__statement {
            margin-top: 7px;
            font-size: 12px;
          }
        }

        /* MOBILE */

        @media (max-width: 700px) {
          .sl-about {
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }

          /* Keep the entire illustration visible */

          .sl-about__image-layer {
            width: 100%;
            z-index: 0;
          }

          .sl-about__image {
            width: 100%;
            height: auto;
            object-fit: contain;
          }

          /* Content becomes an overlay on the lower image area */

          .sl-about__overlay {
            z-index: 1;
            background: linear-gradient(
              180deg,
              transparent 0%,
              rgba(255,233,79,0.02) 28%,
              rgba(255,233,79,0.72) 55%,
              #FFE94F 100%
            );
          }

          .sl-about__content {
            position: relative;
            top: auto;
            left: auto;
            transform: none;
            width: 100%;
            max-width: none;
            padding: 24px 24px 42px;
            z-index: 2;
            margin-top: -5px;
          }

          .sl-about__eyebrow {
            font-size: 10px;
            letter-spacing: 2.5px;
            margin-bottom: 15px;
          }

          .sl-about__heading {
            font-size: clamp(38px, 9vw, 54px);
            line-height: 1.1;
            letter-spacing: -0.04em;
          }

          .sl-about__description {
            margin-top: 18px;
            max-width: 100%;
            font-size: 13px;
            line-height: 1.7;
          }

          .sl-about__description p {
            margin-bottom: 10px;
          }

          .sl-about__statement {
            margin-top: 12px;
            font-size: 14px;
          }
        }

        @media (max-width: 380px) {
          .sl-about__content {
            padding: 20px 18px 32px;
          }

          .sl-about__heading {
            font-size: 36px;
          }

          .sl-about__description {
            font-size: 12px;
          }
        }

        /* ACCESSIBILITY */

        @media (prefers-reduced-motion: reduce) {
          .sl-about__reveal {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      <section
        ref={sectionRef}
        className={`sl-about ${
          visible ? "sl-about--visible" : ""
        }`}
        aria-labelledby="sl-about-heading"
      >
        {/* BACKGROUND ILLUSTRATION */}

        <div className="sl-about__image-layer">
          <img
            src={imageSrc}
            alt="A team collaborating around a table and exploring professional skills"
            className="sl-about__image"
            loading="lazy"
          />
        </div>

        {/* TEXT READABILITY OVERLAY */}

        <div
          className="sl-about__overlay"
          aria-hidden="true"
        />

        {/* ALL TYPOGRAPHY ON THE IMAGE */}

        <div className="sl-about__content">

          <div className="sl-about__eyebrow sl-about__reveal">
            <span className="sl-about__line" />
            WHO WE ARE
          </div>

          <h2
            id="sl-about-heading"
            className="sl-about__heading sl-about__reveal"
          >
            Your Experience.
            <br />
            Your{" "}
            <span className="sl-about__highlight">
              Skills.
            </span>
            <br />
            Your Next Chapter.
          </h2>

          <div className="sl-about__description sl-about__reveal">
            <p>
              At SkillLens, we believe your professional
              experience holds more potential than you realize.
            </p>

            <p>
              Your resume is more than a list of qualifications.
              It tells the story of your skills, achievements,
              and capabilities.
            </p>

            <p>
              We built SkillLens to help you uncover those
              strengths, identify skill gaps, and discover new
              opportunities for professional growth.
            </p>
          </div>

          <div className="sl-about__statement sl-about__reveal">
            We turn your experience into a clearer picture
            of your potential.
          </div>

        </div>
      </section>
    </>
  );
};

export default AboutUs;

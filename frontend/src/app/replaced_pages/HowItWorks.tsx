
import React, { useEffect, useRef, useState } from "react";

const steps = [
  {
    number: "01",
    title: "Upload Your Resume",
    description:
      "Start by uploading your resume. SkillLens extracts your professional experience, education and existing skills.",
  },
  {
    number: "02",
    title: "Discover Your Skill Gaps",
    description:
      "SkillLens compares your existing skills with career requirements to identify strengths and areas where you can improve.",
  },
  {
    number: "03",
    title: "Get Your Career Insights",
    description:
      "Explore your skill matches, identify missing competencies and understand where to focus your professional growth.",
  },
];

interface HowItWorksProps {
  characterSrc?: string;
  className?: string;
}

const CURVE_PATH =
  "M 315 -60 C 520 120 520 680 315 960";

export default function HowItWorks({
  characterSrc = "/Robot Call-Centre Typing Loop.gif",
  className = "",
}: HowItWorksProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  const [progress, setProgress] = useState(0);
  const [anchors, setAnchors] = useState<
    { x: number; y: number }[]
  >([]);

  // =========================================
  // SCROLL PROGRESS
  // Exactly three scroll stages
  // =========================================

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;

    const updateProgress = () => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect();

        const distance = Math.max(
          1,
          rect.height - window.innerHeight
        );

        const value = Math.min(
          1,
          Math.max(0, -rect.top / distance)
        );

        setProgress(value);
      });
    };

    updateProgress();

    window.addEventListener("scroll", updateProgress, {
      passive: true,
    });

    window.addEventListener("resize", updateProgress);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  // =========================================
  // GET POINT POSITIONS FROM THE CURVE
  // =========================================

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;

    const calculatePoints = () => {
      const length = path.getTotalLength();

      // Each point follows the actual SVG curve.
      const positions = [0.22, 0.50, 0.78];

      const points = positions.map((position) => {
        const point = path.getPointAtLength(
          length * position
        );

        return {
          x: point.x,
          y: point.y,
        };
      });

      setAnchors(points);
    };

    calculatePoints();

    window.addEventListener("resize", calculatePoints);

    return () => {
      window.removeEventListener("resize", calculatePoints);
    };
  }, []);

  // =========================================
  // ACTIVE STEP
  // =========================================

  const activeStep =
    progress < 1 / 3
      ? 0
      : progress < 2 / 3
        ? 1
        : 2;

  return (
    <>
      <section
        ref={sectionRef}
        className={`sl-how-it-works ${className}`}
        aria-label="How SkillLens works"
      >
        <div className="sl-how-it-works__sticky">
          <div className="sl-how-it-works__inner">

            {/* LEFT HEADING */}

            <div className="sl-how-it-works__intro">
              <span className="sl-how-it-works__eyebrow">
                YOUR CAREER, IN FOCUS
              </span>

              <h2>
                How It
                <br />
                Works<span>.</span>
              </h2>
            </div>

            {/* CHARACTER ILLUSTRATION */}

            <div
              className="sl-how-it-works__character"
              aria-hidden="true"
            >
              <img
                src={characterSrc}
                alt=""
                draggable={false}
              />
            </div>

            {/* CURVED TIMELINE */}

            <svg
              className="sl-how-it-works__timeline"
              viewBox="0 0 630 900"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <filter
                  id="sl-marker-shadow"
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feDropShadow
                    dx="0"
                    dy="3"
                    stdDeviation="3"
                    floodColor="#542326"
                    floodOpacity="0.15"
                  />
                </filter>
              </defs>

              {/* MAIN CURVED LINE */}

              <path
                ref={pathRef}
                d={CURVE_PATH}
                className="sl-how-it-works__curve"
              />

              {/* THREE CIRCULAR POINTS */}

              {anchors.map((point, index) => (
                <g
                  key={steps[index].number}
                  className={`sl-how-it-works__point ${
                    activeStep === index ? "is-active" : ""
                  }`}
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="35"
                    className="sl-how-it-works__point-circle"
                  />

                  <text
                    x={point.x}
                    y={point.y}
                    className="sl-how-it-works__point-number"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {steps[index].number}
                  </text>
                </g>
              ))}

              {/* ACTIVE MARKER MOVES ALONG THE CURVE */}

              {anchors.length === 3 && (
                <g
                  className="sl-how-it-works__moving-marker"
                  style={{
                    transform: `translate(${anchors[activeStep].x}px, ${anchors[activeStep].y}px)`,
                    transition:
                      "transform 650ms cubic-bezier(.22,1,.36,1)",
                  }}
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="25"
                    filter="url(#sl-marker-shadow)"
                  />

                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {steps[activeStep].number}
                  </text>
                </g>
              )}
            </svg>

            {/* RIGHT SIDE STEP CONTENT */}

            <div className="sl-how-it-works__steps">
              {steps.map((step, index) => (
                <article
                  key={step.number}
                  className={`sl-how-it-works__step ${
                    activeStep === index ? "is-active" : ""
                  }`}
                  aria-current={
                    activeStep === index ? "step" : undefined
                  }
                >
                  <span className="sl-how-it-works__mobile-number">
                    {step.number}
                  </span>

                  <div className="sl-how-it-works__step-content">
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </article>
              ))}
            </div>

            {/* BOTTOM PROGRESS */}

            <div className="sl-how-it-works__progress">
              <span
                style={{
                  transform: `scaleX(${progress})`,
                }}
              />
            </div>

          </div>
        </div>
      </section>

      {/* =====================================
          ALL CSS — SAME FILE
      ===================================== */}

      <style>{`

        @import url(
          'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Oswald:wght@400;500;600&display=swap'
        );

        /* =====================================
           ROOT SECTION
        ===================================== */

        .sl-how-it-works {
          --sl-cream: #FFF1C9;
          --sl-maroon: #542326;
          --sl-ink: #292323;
          --sl-pink: #D94F83;

          position: relative;
          width: 100%;
          min-height: 400svh;

          background: var(--sl-cream);
          color: var(--sl-ink);

          overflow: clip;
          isolation: isolate;
        }

        .sl-how-it-works,
        .sl-how-it-works * {
          box-sizing: border-box;
        }

        /* =====================================
           STICKY CONTAINER
        ===================================== */

        .sl-how-it-works__sticky {
          position: sticky;
          top: 0;

          width: 100%;
          height: 100svh;
          min-height: 620px;

          display: flex;
          align-items: center;
          justify-content: center;

          overflow: hidden;
        }

        .sl-how-it-works__inner {
          position: relative;

          width: 100%;
          max-width: 1600px;

          height: 100svh;
          min-height: 620px;

          margin: 0 auto;
        }

        /* =====================================
           LEFT HEADING
        ===================================== */

        .sl-how-it-works__intro {
          position: absolute;
          z-index: 4;

          top: 12%;
          left: 8%;

          width: 32%;
        }

        .sl-how-it-works__eyebrow {
          display: block;

          margin-bottom: 26px;

          color: var(--sl-maroon);

          font-family: Inter, sans-serif;
          font-size: 12px;
          font-weight: 600;

          letter-spacing: .2em;
        }

        .sl-how-it-works__intro h2 {
          margin: 0;

          color: var(--sl-maroon);

          font-family: Oswald, sans-serif;
          font-size: clamp(48px, 5vw, 76px);

          font-weight: 500;
          line-height: 1.08;

          letter-spacing: -.035em;
        }

        .sl-how-it-works__intro h2 span {
          color: var(--sl-pink);
        }

        /* =====================================
           CHARACTER
        ===================================== */

        .sl-how-it-works__character {
          position: absolute;
          z-index: 1;

          left: 4%;
          bottom: 9%;

          width: 43%;
          max-width: 650px;

          pointer-events: none;
        }

        .sl-how-it-works__character img {
          display: block;

          width: 100%;
          height: auto;

          object-fit: contain;
          user-select: none;
        }

        /* =====================================
           SVG TIMELINE
        ===================================== */

        .sl-how-it-works__timeline {
          position: absolute;
          z-index: 2;

          top: 0;
          left: 27%;

          width: 37%;
          height: 100%;

          /* IMPORTANT:
             Preserve SVG proportions.
             This prevents stretched circles and text. */

          preserveAspectRatio: xMidYMid meet;

          overflow: visible;
          pointer-events: none;
        }

        .sl-how-it-works__curve {
          fill: none;

          stroke: var(--sl-maroon);
          stroke-width: 1.3;

          opacity: .65;

          vector-effect: non-scaling-stroke;
        }

        /* =====================================
           CIRCULAR POINTS
        ===================================== */

        .sl-how-it-works__point-circle {
          fill: var(--sl-cream);

          stroke: var(--sl-maroon);
          stroke-width: 1.5;

          /* Maintain consistent stroke width */

          vector-effect: non-scaling-stroke;

          transition:
            fill .35s ease,
            stroke-width .35s ease;
        }

        .sl-how-it-works__point.is-active
        .sl-how-it-works__point-circle {
          fill: #F8E8BD;
          stroke-width: 2;
        }

        .sl-how-it-works__point-number {
          fill: var(--sl-maroon);

          font-family: Inter, sans-serif;
          font-size: 23px;
          font-weight: 500;

          letter-spacing: 0;

          user-select: none;
        }

        /* =====================================
           MOVING ACTIVE MARKER
        ===================================== */

        .sl-how-it-works__moving-marker {
          pointer-events: none;
        }

        .sl-how-it-works__moving-marker circle {
          fill: var(--sl-maroon);

          stroke: var(--sl-cream);
          stroke-width: 3;

          vector-effect: non-scaling-stroke;
        }

        .sl-how-it-works__moving-marker text {
          fill: var(--sl-cream);

          font-family: Inter, sans-serif;
          font-size: 17px;
          font-weight: 600;
        }

        /* =====================================
           RIGHT CONTENT
        ===================================== */

        .sl-how-it-works__steps {
          position: absolute;
          z-index: 3;

          top: 0;
          right: 5%;

          width: 29%;
          height: 100%;

          display: flex;
          flex-direction: column;
          justify-content: space-evenly;

          padding: 10% 0;
        }

        .sl-how-it-works__step {
          display: block;

          width: 100%;
          max-width: 420px;

          opacity: .35;

          transform: translateY(8px);

          transition:
            opacity .5s ease,
            transform .5s ease;
        }

        .sl-how-it-works__step.is-active {
          opacity: 1;
          transform: translateY(0);
        }

        .sl-how-it-works__step h3 {
          margin: 0 0 12px;

          color: var(--sl-maroon);

          font-family: Oswald, sans-serif;
          font-size: clamp(23px, 2vw, 31px);

          font-weight: 500;
          line-height: 1.2;
        }

        .sl-how-it-works__step p {
          margin: 0;

          max-width: 410px;

          color: var(--sl-ink);

          font-family: Inter, sans-serif;
          font-size: clamp(12px, .95vw, 14px);

          line-height: 1.8;
        }

        .sl-how-it-works__mobile-number {
          display: none;
        }

        /* =====================================
           BOTTOM PROGRESS
        ===================================== */

        .sl-how-it-works__progress {
          position: absolute;

          left: 0;
          bottom: 0;

          width: 100%;
          height: 3px;

          background: rgba(84, 35, 38, .12);

          overflow: hidden;
        }

        .sl-how-it-works__progress span {
          display: block;

          width: 100%;
          height: 100%;

          background: var(--sl-maroon);

          transform-origin: left center;
        }

        /* =====================================
           TABLET
        ===================================== */

        @media (max-width: 1000px) and (min-width: 641px) {

          .sl-how-it-works__intro {
            left: 5%;
            top: 13%;
          }

          .sl-how-it-works__intro h2 {
            font-size: 52px;
          }

          .sl-how-it-works__character {
            left: 1%;
            bottom: 13%;
            width: 43%;
          }

          .sl-how-it-works__timeline {
            left: 25%;
            width: 39%;
          }

          .sl-how-it-works__steps {
            right: 3%;
            width: 30%;
            padding: 12% 0;
          }

          .sl-how-it-works__step h3 {
            font-size: 23px;
          }

          .sl-how-it-works__step p {
            font-size: 11px;
          }
        }

        /* =====================================
           MOBILE
        ===================================== */

        @media (max-width: 640px) {

          .sl-how-it-works {
            min-height: 400svh;
          }

          .sl-how-it-works__sticky {
            align-items: flex-start;

            min-height: 650px;
            height: 100svh;
          }

          .sl-how-it-works__inner {
            min-height: 650px;
          }

          .sl-how-it-works__intro {
            top: 5%;
            left: 7%;

            width: 85%;
          }

          .sl-how-it-works__eyebrow {
            margin-bottom: 12px;
            font-size: 9px;
          }

          .sl-how-it-works__intro h2 {
            font-size: 46px;
          }

          .sl-how-it-works__character {
            top: 18%;
            left: 4%;

            bottom: auto;
            width: 55%;
          }

          .sl-how-it-works__timeline {
            display: none;
          }

          .sl-how-it-works__steps {
            top: 43%;
            left: 7%;
            right: 7%;
            bottom: 4%;

            width: auto;
            height: auto;

            padding: 0 0 0 17px;

            display: flex;
            flex-direction: column;
            justify-content: space-around;
          }

          .sl-how-it-works__steps::before {
            content: "";

            position: absolute;

            top: 8px;
            bottom: 8px;
            left: 0;

            width: 1px;

            background: rgba(84, 35, 38, .4);
          }

          .sl-how-it-works__step {
            position: relative;

            display: grid;
            grid-template-columns: 36px 1fr;

            gap: 12px;

            max-width: none;

            opacity: .35;
            transform: none;
          }

          .sl-how-it-works__step.is-active {
            opacity: 1;
          }

          .sl-how-it-works__mobile-number {
            display: grid;
            place-items: center;

            width: 36px;
            height: 36px;

            border: 1px solid var(--sl-maroon);
            border-radius: 50%;

            background: var(--sl-cream);
            color: var(--sl-maroon);

            font-family: Inter, sans-serif;
            font-size: 12px;
          }

          .sl-how-it-works__step.is-active
          .sl-how-it-works__mobile-number {
            background: var(--sl-maroon);
            color: var(--sl-cream);
          }

          .sl-how-it-works__step h3 {
            margin: 2px 0 7px;
            font-size: 20px;
          }

          .sl-how-it-works__step p {
            font-size: 11px;
            line-height: 1.65;
          }
        }

        /* =====================================
           REDUCED MOTION
        ===================================== */

        @media (prefers-reduced-motion: reduce) {

          .sl-how-it-works__step,
          .sl-how-it-works__point-circle,
          .sl-how-it-works__moving-marker {
            transition: none !important;
          }
        }

      `}</style>
    </>
  );
}

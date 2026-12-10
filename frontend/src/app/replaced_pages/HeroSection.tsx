import React, { useEffect, useRef, useState } from "react";

/* ============================================================================
   SkillLens — Homepage Hero Section
   Full-screen responsive homepage with interactive navigation.
   ============================================================================ */

export type Page = "landing" | "input" | "dashboard";

type Navigate = (page: Page) => void;

interface HeroSectionProps {
  onNavigate: Navigate;
  skillsIdentified?: number;
  insightsGenerated?: number;
}

const HERO_IMAGES = [
  {
    src: "/hero_sec_img_1.png",
    alt: "Illustration: a young professional discovering their hidden skills",
    tone: "#307AE8",
    label: "Discover your skills",
  },
  {
    src: "/hero_sec_img_2.png",
    alt: "Illustration: a character finding the missing pieces of their skill set",
    tone: "#D94F83",
    label: "Identify your gaps",
  },
  {
    src: "/hero_sec_img_3.png",
    alt: "Illustration: a character climbing towards new career opportunities",
    tone: "#F5B51B",
    label: "Progress further",
  },
];

const SLIDE_INTERVAL_MS = 5500;

/* ============================================================================
   ACCESSIBILITY — REDUCED MOTION
   ============================================================================ */

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    setReduced(mq.matches);

    const onChange = (e: MediaQueryListEvent) => {
      setReduced(e.matches);
    };

    mq.addEventListener("change", onChange);

    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/* ============================================================================
   STATISTICS
   ============================================================================ */

function StatValue({
  value,
  placeholder,
}: {
  value?: number;
  placeholder: string;
}) {
  return (
    <span className="hero-stat__value">
      {typeof value === "number" && Number.isFinite(value)
        ? value.toLocaleString()
        : placeholder}
    </span>
  );
}

/* ============================================================================
   HOMEPAGE COMPONENT
   ============================================================================ */

/*
   Integration note:
   In your real application, your main App component should manage the page
   state and render this homepage only when page === "landing".

   This App component is a standalone preview. Connect navigation to
   your existing page renderer when integrating it into your main application.
*/

export default function App() {
  return (
    <div className="skilllens-homepage">
      <style>{HERO_CSS}</style>

      <HeroSection
        onNavigate={() => {}}
        skillsIdentified={148}
        insightsGenerated={312}
      />
    </div>
  );
}

/* ============================================================================
   HERO SECTION
   ============================================================================ */

function HeroSection({
  onNavigate,
  skillsIdentified,
  insightsGenerated,
}: HeroSectionProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const reducedMotion = usePrefersReducedMotion();

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused || reducedMotion) return;

    timerRef.current = window.setInterval(() => {
      setActive((i) => (i + 1) % HERO_IMAGES.length);
    }, SLIDE_INTERVAL_MS);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [paused, reducedMotion]);

  return (
    <section className="hero">

      {/* ILLUSTRATED BACKGROUND */}

      <div
        className="hero__backdrop"
        data-tone={active}
        role="group"
        aria-roledescription="carousel"
        aria-label="SkillLens illustration carousel"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {HERO_IMAGES.map((img, i) => (
          <img
            key={img.src}
            src={img.src}
            alt={i === active ? img.alt : ""}
            aria-hidden={i !== active}
            draggable={false}
            className={
              "hero__slide" + (i === active ? " is-active" : "")
            }
            style={{ backgroundColor: img.tone }}
          />
        ))}

        <div className="hero__wash" aria-hidden="true" />
      </div>

      {/* HERO CONTENT */}

      <div className="hero__content" aria-labelledby="hero-headline">

        <p className="hero__eyebrow">
          <span className="hero__eyebrow-dash" aria-hidden="true" />
          Resume intelligence, read like a story
        </p>

        <h1 className="hero__headline" id="hero-headline">
          <span className="hero__line hero__line--1">
            Discover what
          </span>

          <span className="hero__line hero__line--2">
            you&rsquo;re
            <em className="hero__accent-word"> capable</em>
          </span>

          <span className="hero__line hero__line--3">
            of.
          </span>
        </h1>

        <p className="hero__hand">
          Your next chapter starts here.

          <svg
            className="hero__hand-swash"
            viewBox="0 0 120 14"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <path
              d="M2 9 C 30 2, 60 12, 118 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </p>

        <p className="hero__lede">
          Your experience holds more potential than you think.
          Discover your skills, identify the gaps and find your
          next direction with SkillLens.
        </p>

        <div className="hero__actions">
          <button
            type="button"
            className="hero__cta"
            onClick={() => onNavigate("input")}
          >
            Analyze my resume

            <span className="hero__cta-arrow" aria-hidden="true">
              <svg viewBox="0 0 20 20" width="18" height="18">
                <path
                  d="M3 10h12M10 4.5 15.5 10 10 15.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          <span className="hero__cta-note">
            Takes about a minute &middot; nothing leaves your account
          </span>
        </div>

        {/* CAROUSEL INDICATORS */}

        <div
          className="hero__dots"
          role="tablist"
          aria-label="Choose illustration"
        >
          {HERO_IMAGES.map((img, i) => (
            <button
              key={img.src}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={img.label}
              title={img.label}
              className={
                "hero__dot" + (i === active ? " is-active" : "")
              }
              style={
                i === active
                  ? { backgroundColor: "currentColor" }
                  : undefined
              }
              onClick={() => setActive(i)}
            />
          ))}
        </div>
      </div>

      {/* STATISTICS STRIP */}

      <section
        className="hero-stats"
        aria-label="SkillLens at a glance"
      >
        <div className="hero-stats__cell">
          <StatValue value={100} placeholder="100+" />
          <span className="hero-stats__label">
            Resumes analyzed
          </span>
        </div>

        <div className="hero-stats__cell">
          <StatValue
            value={skillsIdentified}
            placeholder="Counting"
          />
          <span className="hero-stats__label">
            Skills identified
          </span>
        </div>

        <div className="hero-stats__cell">
          <StatValue
            value={insightsGenerated}
            placeholder="Coming soon"
          />
          <span className="hero-stats__label">
            Insights generated
          </span>
        </div>
      </section>
    </section>
  );
}


/* ============================================================================
   CSS
   ============================================================================ */

const HERO_CSS = `

@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600;700&family=Playwrite+USA+Traditional&display=swap');

:root {
  /* SkillLens palette: warm neutral surfaces + deep blue/berry accents */
  --sl-teal: #3867D6;
  --sl-raspberry: #A83F6B;
  --sl-mustard: #9B6900;
  --sl-ivory: #F4EBDD;
  --sl-forest: #26354A;
  --sl-ink: #18243A;
  --sl-cream: #FFF8EF;

  /* NEW: text-safe tones for use over the wash */
  --sl-text-primary: #16223A;     /* near-black, reads clean on cream */
  --sl-text-secondary: #3A2E30;   /* warm dark, better than rgba() */
  --sl-text-muted: #5C4F4A;

  /* NEW: backdrop tint that matches the image grid */
  --sl-tint-1: #307AE8;  /* image one */
  --sl-tint-2: #D94F83;  /* image two */
  --sl-tint-3: #F5B51B;  /* image three */
}

/* =========================================================
   FULL SCREEN HOMEPAGE
   ========================================================= */

.skilllens-homepage {
  width: 100%;
  height: 100vh;
  height: 100svh;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--sl-cream);
  position: relative;
  isolation: isolate;
  font-family: 'Inter', sans-serif;
}

/* =========================================================
   HERO POSTER
   ========================================================= */

.hero {
  position: relative;

  flex: 1 1 auto;
  min-height: 0;
  width: 100%;

  display: flex;
  flex-direction: column;

  overflow: hidden;
  isolation: isolate;
}

/* BACKGROUND CAROUSEL */

.hero__backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.hero__backdrop[data-tone="0"] { --slide-tone: var(--sl-tint-1); }
.hero__backdrop[data-tone="1"] { --slide-tone: var(--sl-tint-2); }
.hero__backdrop[data-tone="2"] { --slide-tone: var(--sl-tint-3); }

.hero__slide {
  position: absolute;
  inset: 0;

  width: 100%;
  height: 100%;

  object-fit: cover;
  object-position: 78% center;

  opacity: 0;
  transform: translateX(40px);

  transition:
    opacity 900ms cubic-bezier(0.45, 0, 0.2, 1),
    transform 900ms cubic-bezier(0.45, 0, 0.2, 1);

  will-change: opacity, transform;
}

.hero__slide.is-active {
  opacity: 1;
  transform: translateX(0);
  z-index: 1;
}

/* TEXT BACKGROUND WASH — per-slide tinted */

.hero__wash {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;

  background:
    /* 1) opaque cream plate on the left, fades out before the illustration subject */
    linear-gradient(
      105deg,
      rgba(255, 248, 239, 0.96) 0%,
      rgba(255, 248, 239, 0.92) 34%,
      rgba(255, 248, 239, 0.55) 44%,
      rgba(255, 248, 239, 0.0)  54%
    ),
    /* 2) radial tone accent bleeding in from the image side */
    radial-gradient(
      120% 90% at 88% 60%,
      color-mix(in srgb, var(--slide-tone, #307AE8) 28%, transparent) 0%,
      transparent 55%
    );

  transition: background 700ms ease;
}

/* =========================================================
   HERO TEXT
   ========================================================= */

.hero__content {
  position: relative;
  z-index: 3;

  display: flex;
  flex-direction: column;
  align-items: flex-start;

  width: min(46%, 640px);

  padding:
    clamp(100px, 18vh, 220px)
    0
    clamp(10px, 2vh, 22px)
    clamp(22px, 5vw, 88px);

  color: var(--sl-text-primary);

  margin-top: clamp(50px, 13vh, 170px);
}

.hero__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;

  margin: 0 0 clamp(8px, 1.5vh, 20px);

  font: 700 12px/1 'Inter', sans-serif;
  letter-spacing: 0.18em;
  text-transform: uppercase;

  color: var(--sl-text-primary);
}

.hero__eyebrow-dash {
  width: 34px;
  height: 2px;
  background: var(--sl-raspberry);
}

.hero__headline {
  margin: 0;

  font-family: 'Oswald', sans-serif;
  font-weight: 700;

  font-size: clamp(48px, 6.2vw, 100px);
  line-height: 0.98;
  letter-spacing: -0.015em;
  text-transform: lowercase;

  color: var(--sl-text-primary);
  text-shadow: 0 1px 0 rgba(255, 248, 239, 0.9);
}

.hero__line {
  display: block;
}

.hero__line--2 {
  padding-left: clamp(18px, 2.8vw, 56px);
}

.hero__accent-word {
  font-style: normal;
  color: #8E2E56;
}

.hero__line--3 {
  color: var(--sl-text-primary);
}

.hero__hand {
  display: inline-flex;
  flex-direction: column;
  gap: 2px;

  margin: clamp(6px, 1.5vh, 14px) 0 0 clamp(20px, 3vw, 72px);

  font-family: 'Playwrite USA Traditional', cursive;
  font-size: clamp(14px, 1.4vw, 19px);

  color: #2A5BC4;
}

.hero__hand-swash {
  width: 110px;
  height: 12px;
  color: var(--sl-mustard);
}

.hero__lede {
  margin: clamp(8px, 2vh, 20px) 0 0;
  max-width: 46ch;

  font: 500 clamp(13px, 1.15vw, 17px)/1.55 'Inter', sans-serif;

  color: var(--sl-text-secondary);
}

/* CTA */

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;

  margin-top: clamp(12px, 2.5vh, 26px);
}

.hero__cta {
  display: inline-flex;
  align-items: center;
  gap: 12px;

  padding: 13px 22px;

  border: 0;
  border-radius: 999px;
  cursor: pointer;

  background: var(--sl-text-primary);
  color: var(--sl-cream);

  font: 600 14px 'Inter', sans-serif;
  letter-spacing: 0.01em;

  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.12) inset,
    0 18px 30px -18px rgba(22, 34, 58, 0.55);

  transition:
    transform 200ms ease,
    box-shadow 200ms ease,
    background 200ms ease;
}

.hero__cta:hover {
  background: #0B1526;
  transform: translateY(-2px);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.12) inset,
    0 24px 34px -18px rgba(22, 34, 58, 0.6);
}

.hero__cta:active {
  transform: translateY(0);
}

.hero__cta-arrow {
  display: grid;
  place-items: center;

  width: 27px;
  height: 27px;

  border-radius: 999px;

  background: var(--sl-tint-3);
  color: #1B1408;

  transition: transform 200ms ease;
}

.hero__cta:hover .hero__cta-arrow {
  transform: translateX(4px);
}

.hero__cta-note {
  font: 400 11px/1.4 'Inter', sans-serif;
  color: var(--sl-text-muted);
}

/* CAROUSEL DOTS */

.hero__dots {
  display: flex;
  gap: 10px;

  margin-top: clamp(12px, 2.5vh, 30px);

  color: var(--sl-text-primary);
}

.hero__dot {
  width: 26px;
  height: 5px;

  border-radius: 999px;
  border: 0;
  cursor: pointer;
  padding: 0;

  background: rgba(22, 34, 58, 0.28);

  transition:
    background 220ms ease,
    width 220ms ease;
}

.hero__dot:hover {
  background: rgba(22, 34, 58, 0.5);
}

.hero__dot.is-active {
  width: 40px;
}

/* =========================================================
   STATISTICS STRIP
   ========================================================= */

.hero-stats {
  position: relative;
  z-index: 3;

  flex: 0 0 auto;

  display: grid;
  grid-template-columns: repeat(3, 1fr);

  margin: 0 clamp(16px, 5vw, 88px) 0;

  background: #FBF3E6;

  border: 1px solid rgba(22, 34, 58, 0.14);
  border-bottom: 0;

  border-radius: 20px 20px 0 0;

  box-shadow: 0 -18px 40px -32px rgba(22, 34, 58, 0.4);

  overflow: hidden;
}

.hero-stats__cell {
  position: relative;

  display: flex;
  flex-direction: column;
  gap: 5px;

  padding:
    clamp(12px, 2vh, 24px)
    clamp(14px, 2.5vw, 36px);
}

.hero-stats__cell + .hero-stats__cell::before {
  content: "";

  position: absolute;
  left: 0;
  top: 18%;
  bottom: 18%;

  width: 1px;

  background: rgba(22, 34, 58, 0.12);
}

.hero-stat__value {
  font-family: 'Oswald', sans-serif;
  font-weight: 600;

  font-size: clamp(28px, 3.5vw, 52px);
  line-height: 1;

  color: var(--sl-text-primary);
  letter-spacing: -0.01em;
}

.hero-stats__cell:first-child .hero-stat__value::after {
  content: "+";
  color: var(--sl-tint-2);
}

.hero-stats__label {
  font: 500 clamp(9px, 0.9vw, 12px)/1.5 'Inter', sans-serif;
  letter-spacing: 0.1em;
  text-transform: uppercase;

  color: var(--sl-text-muted);
}

.hero-stats__cell:nth-child(2) .hero-stat__value {
  color: var(--sl-tint-1);
}

.hero-stats__cell:nth-child(3) .hero-stat__value {
  color: #B07A00;
}

/* =========================================================
   ENTRANCE ANIMATIONS
   ========================================================= */

@keyframes hero-rise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero__eyebrow,
.hero__headline,
.hero__hand,
.hero__lede,
.hero__actions {
  animation: hero-rise 700ms cubic-bezier(0.3, 0, 0.2, 1) both;
}

.hero__eyebrow { animation-delay: 60ms; }
.hero__headline { animation-delay: 140ms; }
.hero__hand { animation-delay: 240ms; }
.hero__lede { animation-delay: 320ms; }
.hero__actions { animation-delay: 400ms; }

.hero__backdrop {
  animation: hero-rise 800ms cubic-bezier(0.3, 0, 0.2, 1) 120ms both;
}

.hero-stats {
  animation: hero-rise 800ms cubic-bezier(0.3, 0, 0.2, 1) 480ms both;
}

/* =========================================================
   LAPTOPS AND SMALL DESKTOPS
   ========================================================= */

@media (max-width: 1080px) {
  .hero__content {
    width: min(56%, 560px);
  }

  .hero__headline {
    font-size: clamp(48px, 6vw, 76px);
  }
}

/* =========================================================
   TABLETS
   ========================================================= */

@media (max-width: 860px) {
  .hero__content {
    width: 100%;
    max-width: 640px;

    padding:
      12px
      20px
      10px
      clamp(20px, 5vw, 40px);
  }

  .hero__headline {
    font-size: clamp(42px, 7vw, 66px);
    text-shadow: none;
  }

  .hero__slide {
    object-position: 85% 30%;
  }

  .hero__wash {
    background:
      linear-gradient(
        180deg,
        rgba(255, 248, 239, 0.97) 0%,
        rgba(255, 248, 239, 0.93) 40%,
        rgba(255, 248, 239, 0.55) 58%,
        rgba(255, 248, 239, 0.0)  74%
      ),
      radial-gradient(
        120% 70% at 80% 90%,
        color-mix(in srgb, var(--slide-tone, #307AE8) 30%, transparent) 0%,
        transparent 60%
      );
  }

  .hero__lede {
    max-width: 52ch;
  }

  .hero-stats {
    grid-template-columns: repeat(3, 1fr);
    margin-inline: 12px;
  }

  .hero-stats__cell {
    padding: 10px 8px;
  }

  .hero-stats__label {
    font-size: 9px;
    letter-spacing: 0.05em;
  }

  .hero-stat__value {
    font-size: clamp(24px, 4vw, 38px);
  }
}

/* =========================================================
   MOBILE
   ========================================================= */

@media (max-width: 560px) {
  .hero__content {
    padding: 10px 16px 8px;
  }

  .hero__eyebrow {
    font-size: 9px;
    letter-spacing: 0.12em;
    margin-bottom: 8px;
  }

  .hero__headline {
    font-size: clamp(38px, 10vw, 52px);
  }

  .hero__hand {
    font-size: 13px;
    margin-top: 6px;
  }

  .hero__hand-swash {
    width: 85px;
  }

  .hero__lede {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.4;
  }

  .hero__actions {
    gap: 6px;
    margin-top: 10px;
  }

  .hero__cta {
    width: auto;
    padding: 9px 14px;
    font-size: 12px;
    gap: 8px;
  }

  .hero__cta-arrow {
    width: 23px;
    height: 23px;
  }

  .hero__cta-note {
    font-size: 9px;
  }

  .hero__dots {
    margin-top: 10px;
  }

  .hero-stats {
    margin-inline: 8px;
    border-radius: 12px 12px 0 0;
  }

  .hero-stats__cell {
    padding: 9px 5px;
    gap: 4px;
  }

  .hero-stat__value {
    font-size: clamp(21px, 6vw, 30px);
  }

  .hero-stats__label {
    font-size: 7px;
    letter-spacing: 0.02em;
  }

  .hero__slide {
    object-position: 88% 25%;
  }
}

/* =========================================================
   VERY SHORT SCREENS
   ========================================================= */

@media (max-height: 700px) and (min-width: 561px) {
  .hero__content {
    padding-top: 10px;
    padding-bottom: 8px;
  }

  .hero__eyebrow {
    margin-bottom: 8px;
  }

  .hero__headline {
    font-size: clamp(44px, 5vw, 68px);
  }

  .hero__hand {
    margin-top: 5px;
  }

  .hero__lede {
    margin-top: 8px;
    line-height: 1.4;
  }

  .hero__actions {
    margin-top: 10px;
  }

  .hero__dots {
    margin-top: 10px;
  }

  .hero-stats__cell {
    padding-top: 10px;
    padding-bottom: 10px;
  }
}

/* =========================================================
   REDUCED MOTION
   ========================================================= */

@media (prefers-reduced-motion: reduce) {
  .hero__slide {
    transition: opacity 300ms ease;
    transform: none;
  }

  .hero__wash {
    transition: none;
  }

  .hero__eyebrow,
  .hero__headline,
  .hero__hand,
  .hero__lede,
  .hero__actions,
  .hero__backdrop,
  .hero-stats,
  .hero__cta,
  .hero__cta-arrow {
    animation: none !important;
    transition: none !important;
  }
}

`;
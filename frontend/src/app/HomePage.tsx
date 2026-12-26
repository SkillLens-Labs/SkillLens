type Page = "home" | "input" | "dashboard";
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface HomePageProps {
  onNavigate?: (nextPage: Page) => void;
  /** Called by every "Analyze my resume" button. Route to your upload page here. */
  onGetStarted: () => void;
}

/* ============================ Scroll hooks ============================ */

/** Reveals every [data-reveal] element once it enters the viewport. */
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!els) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root]);
}

/** Feeds scroll position to CSS (--sy) and the progress bar. Nav removed (AppLayout owns the header). */

function useScrollFx(
  root: React.RefObject<HTMLElement | null>,
  bar: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;

      const scrollTop = window.scrollY;

      const scrollHeight =
        document.documentElement.scrollHeight -
        window.innerHeight;

      const progress =
        scrollHeight > 0
          ? Math.min(1, Math.max(0, scrollTop / scrollHeight))
          : 0;

      root.current?.style.setProperty(
        "--sy",
        String(Math.round(scrollTop))
      );

      if (bar.current) {
        bar.current.style.transform =
          `scaleX(${progress})`;
      }
    };

    const onScroll = () => {
      if (!raf) {
        raf = requestAnimationFrame(update);
      }
    };

    update();

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);

      if (raf) {
        cancelAnimationFrame(raf);
      }
    };
  }, [root, bar]);
}


/* ============================== Pieces ============================== */

const Arrow: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const Spinner: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <path
        id="hp-circle"
        d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"
      />
    </defs>
    <circle
      cx="60"
      cy="60"
      r="58"
      fill="#ff8fc2"
      stroke="#000"
      strokeWidth="3"
    />
    <text
      fontFamily="Archivo Black, Impact, sans-serif"
      fontSize="12.5"
      fill="#000"
      letterSpacing="1.2"
    >
      <textPath href="#hp-circle">
        Read it like a recruiter • Read it like a recruiter •
      </textPath>
    </text>
    <path
      d="M60 42 L64 56 L78 60 L64 64 L60 78 L56 64 L42 60 L56 56 Z"
      fill="#000"
    />
  </svg>
);

const marqueeItems = [
  "Skills matched",
  "Gaps found",
  "Fit score",
  "Next steps",
  "Resume + job description",
  "Plain answers",
];

const Marquee: React.FC<{ reverse?: boolean; tone: "ink" | "blue" }> = ({
  reverse,
  tone,
}) => (
  <div className={`hp-marquee hp-marquee-${tone}`} aria-hidden="true">
    <div className={`hp-marquee-track${reverse ? " is-reverse" : ""}`}>
      {[0, 1].map((k) => (
        <div className="hp-marquee-set" key={k}>
          {marqueeItems.map((t) => (
            <span className="hp-marquee-item" key={t + k}>
              {t}
              <i className="hp-marquee-star" />
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

/* ------------------------- Hero sample report ------------------------- */

const SampleReport: React.FC = () => (
  <div className="hp-report">
    <div className="hp-report-bar">
      <i />
      <i />
      <i />
      <span>sample-report</span>
    </div>
    <div className="hp-report-body">
      <div className="hp-report-row">
        <b>Fit for this job</b>
        <span className="hp-score">82%</span>
      </div>
      <div className="hp-meter">
        <span />
      </div>

      <div className="hp-report-group">
        <p>Matched</p>
        <div className="hp-chips">
          <em className="hp-chip hp-chip-ok">React</em>
          <em className="hp-chip hp-chip-ok">TypeScript</em>
          <em className="hp-chip hp-chip-ok">REST APIs</em>
        </div>
      </div>
      <div className="hp-report-group">
        <p>Missing</p>
        <div className="hp-chips">
          <em className="hp-chip hp-chip-miss">Docker</em>
          <em className="hp-chip hp-chip-miss">CI/CD</em>
        </div>
      </div>
      <div className="hp-tip">
        <b>Next step</b> Add one project that shows deployment work.
      </div>
    </div>
  </div>
);

/* -------------------------- How it works steps -------------------------- */

const StepArt1: React.FC = () => (
  <div className="hp-art hp-art-drop">
    <div className="hp-art-drop-box">
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    </div>
    <div className="hp-art-file">resume.pdf</div>
  </div>
);

const StepArt2: React.FC = () => (
  <div className="hp-art hp-art-text">
    <i style={{ width: "92%" }} />
    <i style={{ width: "74%" }} />
    <i style={{ width: "86%" }} />
    <i style={{ width: "58%" }} />
    <i className="hp-art-hl" style={{ width: "66%" }} />
  </div>
);

const StepArt3: React.FC = () => (
  <div className="hp-art hp-art-bars">
    <span style={{ height: "46%" }} />
    <span style={{ height: "82%" }} />
    <span style={{ height: "62%" }} />
    <span style={{ height: "94%" }} />
    <span style={{ height: "38%" }} />
  </div>
);

const steps = [
  {
    n: "01",
    title: "Upload your resume",
    body: "Drop in a PDF or DOCX up to 10 MB. SkillLens reads your experience, projects and skills.",
    tone: "blue",
    Art: StepArt1,
  },
  {
    n: "02",
    title: "Add a job description",
    body: "Upload it or paste the text. This step is optional, but it turns on matching and gap detection.",
    tone: "pink",
    Art: StepArt2,
  },
  {
    n: "03",
    title: "Read your dashboard",
    body: "See what matches, what is missing and what to change first, with a recommendation for each gap.",
    tone: "mint",
    Art: StepArt3,
  },
];

/* ============================== Page ============================== */

export default function HomePage({ onGetStarted }: HomePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useReveal(rootRef);
  useScrollFx(rootRef, barRef);

return (
  <>
    {typeof document !== "undefined" &&
      createPortal(
        <div className="hp-progress" aria-hidden="true">
          <div ref={barRef} />
        </div>,
        document.body
      )}

    <div className="hp" ref={rootRef}>

      {/* ------------------------------ Hero ------------------------------ */}
      <header className="hp-hero" id="top">
        <div className="hp-shape hp-shape-star" aria-hidden="true" />
        <div className="hp-shape hp-shape-circle" aria-hidden="true" />
        <div className="hp-shape hp-shape-square" aria-hidden="true" />

        <div className="hp-hero-copy">
          <div
            className="hp-eyebrow hp-load"
            style={{ ["--d" as any]: "300ms" }}
          >
            <span className="hp-eyebrow-dot" />
            RESUME INTELLIGENCE, MADE CLEAR
          </div>
          <h1 className="hp-h1">
            <span className="hp-line">
              <span style={{ ["--d" as any]: "0ms" }}>Know exactly</span>
            </span>
            <span className="hp-line">
             <span className="hp-line">
  <span className="hp-mark" style={{ ["--d" as any]: "120ms" }}>
    why your{" "}
    <span
      style={{
        color: "var(--blue)",
        WebkitTextStroke: "1px var(--ink)",
      }}
    >
      resume
    </span>
  </span>
</span>
            </span>
            <span className="hp-line">
              <span style={{ ["--d" as any]: "240ms" }}>
  gets{" "}
  <span
    style={{
      color: "var(--pink)",
      WebkitTextStroke: "1px var(--ink)",
    }}
  >
    skipped.
  </span>
</span>
            </span>
          </h1>
          <p className="hp-lead hp-load" style={{ ["--d" as any]: "520ms" }}>
            Upload your resume and a job description. SkillLens shows the skills
            you match, the ones you are missing and what to fix first.
          </p>
          <div
            className="hp-cta-row hp-load"
            style={{ ["--d" as any]: "660ms" }}
          >
            <button
              type="button"
              className="hp-btn hp-btn-blue"
              onClick={onGetStarted}
            >
              Analyze my resume <Arrow />
            </button>
            <a className="hp-btn hp-btn-white" href="#how">
              See how it works
            </a>
          </div>
          <a
            className="hp-scroll-cue hp-load"
            style={{ ["--d" as any]: "820ms" }}
            href="#how"
            aria-label="Scroll to see how SkillLens works"
          >
            <span className="hp-scroll-cue-line" />
            <span>SCROLL TO EXPLORE</span>
          </a>
        </div>

        <div
          className="hp-hero-art hp-load hp-load-pop"
          style={{ ["--d" as any]: "400ms" }}
        >
          <div className="hp-float">
            <SampleReport />
          </div>
          <Spinner className="hp-spinner" />
        </div>
      </header>

      <Marquee tone="ink" />

      {/* --------------------------- How it works --------------------------- */}
      <section className="hp-section hp-how" id="how">
        <div className="hp-section-head" data-reveal>
          <h2 className="hp-h2">How it works</h2>
          <p className="hp-sub">
            Three steps. Most people finish in under a minute.
          </p>
        </div>

        <div className="hp-stack">
          {steps.map((s, i) => (
            <article
              key={s.n}
              className={`hp-step hp-step-${s.tone}`}
              style={{ ["--i" as any]: i }}
              data-reveal="up"
            >
              <div className="hp-step-num">{s.n}</div>
              <div className="hp-step-text">
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
              <div className="hp-step-art">
                <s.Art />
              </div>
            </article>
          ))}
        </div>
      </section>

      <Marquee tone="blue" reverse />

      {/* ------------------------------ About ------------------------------ */}
      <section className="hp-section hp-about" id="about">
        <div className="hp-about-left" data-reveal="left">
          <h2 className="hp-h2">About us</h2>
          <p className="hp-about-p">
            Most resume tools hand you a score and walk away. We think a score
            is only useful if it tells you what to change.
          </p>
          <p className="hp-about-p">
            SkillLens compares your resume with the job in front of you and
            explains the gaps in plain language, so your next edit is obvious.
          </p>
          <button
            type="button"
            className="hp-btn hp-btn-ink"
            onClick={onGetStarted}
          >
            Try it on your resume <Arrow />
          </button>
        </div>

        <div className="hp-about-right">
          {[
            {
              t: "Specific over vague",
              b: "Every finding points at a skill, a line or a gap. No generic advice.",
              c: "sun",
              r: "-1.5deg",
            },
            {
              t: "Gaps come with next steps",
              b: "Knowing what is missing is half of it. We also suggest what to add.",
              c: "pink",
              r: "1.2deg",
            },
            {
              t: "One job at a time",
              b: "Your resume is judged against the role you are applying for, not an average.",
              c: "mint",
              r: "-0.8deg",
            },
          ].map((p, i) => (
            <div
              key={p.t}
              className={`hp-tile hp-tile-${p.c}`}
              style={{ ["--r" as any]: p.r, ["--d" as any]: `${i * 110}ms` }}
              data-reveal="right"
            >
              <h3>{p.t}</h3>
              <p>{p.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ CTA ------------------------------ */}
      <section className="hp-cta-wrap">
        <div className="hp-cta" data-reveal="pop">
          <h2 className="hp-h2">Ready to see your gaps?</h2>
          <p className="hp-sub">
            Upload a resume and get your first report in seconds.
          </p>
          <button
            type="button"
            className="hp-btn hp-btn-ink hp-btn-lg"
            onClick={onGetStarted}
          >
            Analyze my resume <Arrow />
          </button>
        </div>
      </section>

      {/* ----------------------------- Footer ----------------------------- */}
      <footer className="hp-footer">
        <div className="hp-footer-top">
          <div className="hp-footer-blurb">
            <a className="hp-logo hp-logo-light" href="#top">
              <span className="hp-logo-mark">S</span>
              SkillLens
            </a>
            <p>
              Resume and job description analysis that tells you what to fix.
            </p>
          </div>
          <div className="hp-footer-col">
            <h4>Explore</h4>
            <a href="#how">How it works</a>
            <a href="#about">About us</a>
          </div>
          <div className="hp-footer-col">
            <h4>Get started</h4>
            <button type="button" onClick={onGetStarted}>
              Analyze my resume
            </button>
            <a href="#top">Back to top</a>
          </div>
        </div>
        <div className="hp-wordmark" aria-hidden="true">
          SkillLens
        </div>
        <div className="hp-footer-bottom">
          <span>
            © {new Date().getFullYear()} SkillLens. All rights reserved.
          </span>
        </div>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Archivo+Black&display=swap');

        html { scroll-behavior: smooth; scroll-padding-top: 96px; }
        html, body { margin: 0; padding: 0; height: auto; overflow-x: hidden; overflow-y: auto; }
        #root { height: auto; overflow: visible; }

        .hp {
          --ink: #000; --paper: #fff; --sun: #ffd93d; --blue: #6c8cff; --pink: #ff8fc2; --mint: #2fe08a; --red: #ff5a4d;
          --line: 3px solid var(--ink);
          --sy: 0;
          --display: 'Archivo Black', 'Archivo', Impact, sans-serif;
          /* Height of the AppLayout header. AppLayout can override this on
             :root by measuring the real header; this is the fallback. */
          --header-offset: 76px;
          font-family: 'Archivo', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
          color: var(--ink);
          background: var(--sun);
          background-image: radial-gradient(#000 1.4px, transparent 1.6px);
          background-size: 22px 22px;
          overflow-x: clip;
          position: relative;
        }
        .hp *, .hp *::before, .hp *::after { box-sizing: border-box; }
        .hp a { color: inherit; text-decoration: none; }
        .hp :focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 6px var(--paper); }

        /* ---------- Scroll progress ---------- */

/* ---------- Scroll progress bar ---------- */

.hp-progress {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 3px !important;

  z-index: 999999 !important;

  background: #ffffff;
  border-bottom: 3px solid #000000;

  pointer-events: none;
  overflow: hidden;
}

.hp-progress > div {
  display: block;
  width: 100%;
  height: 100%;

  background: #ff8fc2;

  transform-origin: left center;
  transform: scaleX(0);

  border-right: 3px solid #000000;

  transition: transform 0.05s linear;
  will-change: transform;
}

        /* ---------- Buttons ---------- */
        .hp-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 10px;
          padding: 14px 26px; font-family: inherit; font-weight: 700; font-size: 16px; color: var(--paper);
          background: var(--paper); border: var(--line); border-radius: 6px; box-shadow: 5px 5px 0 var(--ink);
          cursor: pointer; transition: transform 0.08s ease, box-shadow 0.08s ease; white-space: nowrap;
        }
        .hp-btn:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--ink); }
        .hp-btn:active { transform: translate(5px, 5px); box-shadow: 0 0 0 var(--ink); }
        .hp-btn svg { transition: transform 0.15s ease; }
        .hp-btn:hover svg { transform: translateX(4px); }
        .hp-btn-blue { background: var(--blue); }
        .hp-btn-white { background: var(--paper); }
        .hp-btn-ink { background: var(--ink); color: var(--paper); }
        .hp-btn-sm { padding: 9px 18px; font-size: 14.5px; box-shadow: 4px 4px 0 var(--ink); }
        .hp-btn-lg { padding: 18px 34px; font-size: 18px; }
        .hp-btn-ink:hover { box-shadow: 8px 8px 0 var(--pink); }

        .hp-logo { display: inline-flex; align-items: center; gap: 10px; font-family: var(--display); font-size: 20px; }
        .hp-logo-mark { width: 34px; height: 34px; display: grid; place-items: center; background: var(--blue); border: 3px solid var(--ink); border-radius: 4px; font-size: 18px; color: var(--ink); transition: transform 0.2s ease; }
        .hp-logo:hover .hp-logo-mark { transform: rotate(-12deg) scale(1.08); }
        .hp-logo-light { color: var(--paper); }

        /* ---------- Hero (fits the viewport on load, clears the header) ---------- */
        .hp-hero {
          position: relative;
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          align-items: center;
          gap: 56px;
          width: 100%;
          max-width: 1240px;
          margin: 0 auto;
          /* Fill one viewport below the header. */
          min-height: calc(100svh - var(--header-offset));
          /* Reserve room for the fixed header plus a small gap so nothing
             tucks under the nav (eyebrow / first headline line). */
          padding:
            calc(var(--header-offset))
            clamp(20px, 4vh, 48px)
            clamp(24px, 4vh, 56px);
          scroll-margin-top: calc(var(--header-offset) + 16px);
        }
.hp-h1 {
  margin: 0;
  font-family: var(--display);
  font-weight: 400;
  font-size: clamp(38px, 5.4vw, 82px);
  line-height: 1.05;
  letter-spacing: -0.02em;
}

.hp-line {
  display: block;
  overflow: hidden;
  padding-bottom: 4px;
}

.hp-line > span {
  display: inline-block;
  transform: translateY(110%);
  animation: hp-rise 0.8s cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
  animation-delay: var(--d, 0ms);
}

.hp-mark {
  display: inline-block;
  background: var(--paper);
  border: var(--line);
  padding: 0 14px;
  box-shadow: 8px 8px 0 var(--ink);
  margin: 0;
}

.hp-lead {
  max-width: 52ch;
  margin: 18px 0 8px;
  font-size: 18px;
  line-height: 1.2;
  font-weight: 900;
  font-stretch: 125%;
  color: var(--ink);
  -webkit-text-stroke: 1.2px var(--paper);
  paint-order: stroke fill;
}

        .hp-cta-row { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 15px; }
        .hp-load { opacity: 0; transform: translateY(24px); animation: hp-in 0.7s ease forwards; animation-delay: var(--d, 0ms); }
        .hp-load-pop { transform: translateY(40px) rotate(4deg) scale(0.92); animation-name: hp-pop; }
        @keyframes hp-rise { to { transform: translateY(0); } }
        @keyframes hp-in { to { opacity: 1; transform: none; } }
        @keyframes hp-pop { 0% { opacity: 0; } 100% { opacity: 1; transform: none; } }

        .hp-hero-art { position: relative; justify-self: center; width: 100%; max-width: 440px; }
        .hp-float { animation: hp-bob 5s ease-in-out infinite; }
        @keyframes hp-bob { 0%, 100% { transform: translateY(0) rotate(2deg); } 50% { transform: translateY(-14px) rotate(-1deg); } }
        .hp-spinner { position: absolute; width: 124px; height: 124px; right: -34px; bottom: -44px; animation: hp-spin 14s linear infinite; filter: drop-shadow(5px 5px 0 #000); }
        @keyframes hp-spin { to { transform: rotate(360deg); } }

        /* parallax shapes driven by --sy */
        .hp-shape { position: absolute; border: var(--line); pointer-events: none; }
        .hp-shape-star { width: 70px; height: 70px; left: 4%; top: 100px; background: var(--pink); border-radius: 50%; transform: translateY(calc(var(--sy) * -0.18px)); }
        .hp-shape-circle { width: 120px; height: 120px; right: 6%; top: 80px; background: var(--mint); border-radius: 50%; transform: translateY(calc(var(--sy) * 0.22px)); }
        .hp-shape-square { width: 64px; height: 64px; left: 46%; bottom: 60px; background: var(--blue); transform: translateY(calc(var(--sy) * -0.12px)) rotate(calc(var(--sy) * 0.12deg)); box-shadow: 5px 5px 0 var(--ink); }

        /* sample report */
        .hp-report { background: var(--paper); border: var(--line); border-radius: 8px; box-shadow: 10px 10px 0 var(--ink); overflow: hidden; }
        .hp-report-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: var(--blue); border-bottom: var(--line); }
        .hp-report-bar i { width: 13px; height: 13px; background: var(--paper); border: 2px solid var(--ink); border-radius: 50%; }
        .hp-report-bar span { margin-left: 8px; font-weight: 700; font-size: 14px; }
        .hp-report-body { padding: 20px 20px 22px; display: grid; gap: 16px; }
        .hp-report-row { display: flex; align-items: center; justify-content: space-between; font-size: 17px; }
        .hp-score { font-family: var(--display); font-size: 34px; background: var(--sun); border: var(--line); padding: 0 12px; transform: rotate(3deg); }
        .hp-meter { height: 22px; border: var(--line); background: var(--paper); border-radius: 4px; overflow: hidden; }
        .hp-meter span { display: block; height: 100%; width: 0; background: var(--mint); border-right: var(--line); animation: hp-fill 1.4s 1.1s cubic-bezier(0.2, 0.9, 0.25, 1) forwards; }
        @keyframes hp-fill { to { width: 82%; } }
        .hp-report-group p { margin: 0 0 8px; font-weight: 700; font-size: 14px; }
        .hp-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .hp-chip { font-style: normal; font-weight: 700; font-size: 13.5px; padding: 4px 12px; border: 2px solid var(--ink); border-radius: 999px; }
        .hp-chip-ok { background: var(--mint); }
        .hp-chip-miss { background: var(--paper); border-style: dashed; }
        .hp-tip { padding: 12px 14px; font-size: 14px; line-height: 1.45; background: var(--pink); border: var(--line); border-radius: 6px; }
        .hp-tip b { display: block; margin-bottom: 2px; }

        /* ---------- Marquee ---------- */
        .hp-marquee { position: relative; z-index: 2; overflow: hidden; border-block: var(--line); transform: rotate(-1.2deg); margin: 0 -20px; }
        .hp-marquee-ink { background: var(--ink); color: var(--sun); }
        .hp-marquee-blue { background: var(--blue); color: var(--ink); }
        .hp-marquee-track { display: flex; width: max-content; animation: hp-scroll 28s linear infinite; }
        .hp-marquee-track.is-reverse { animation-direction: reverse; }
        .hp-marquee:hover .hp-marquee-track { animation-play-state: paused; }
        .hp-marquee-set { display: flex; flex-shrink: 0; }
        .hp-marquee-item { display: inline-flex; align-items: center; gap: 28px; padding: 16px 28px 16px 0; font-family: var(--display); font-size: 26px; white-space: nowrap; }
        .hp-marquee-star { width: 16px; height: 16px; background: currentColor; transform: rotate(45deg); }
        @keyframes hp-scroll { to { transform: translateX(-50%); } }

        /* ---------- Sections ---------- */
        .hp-section { max-width: 1240px; margin: 0 auto; padding: 120px 32px; }
        .hp-section-head { margin-bottom: 56px; }
        .hp-h2 { margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(36px, 5vw, 64px); line-height: 1.05; letter-spacing: -0.02em; }
        .hp-sub { margin: 14px 0 0; font-size: 19px; font-weight: 600; max-width: 56ch; line-height: 1.5; }

        /* reveal */
        [data-reveal] { opacity: 0; transform: translateY(40px); transition: opacity 0.6s ease, transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1); transition-delay: var(--d, 0ms); }
        [data-reveal="left"] { transform: translateX(-50px); }
        [data-reveal="right"] { transform: translateX(60px) rotate(var(--r, 0deg)); }
        [data-reveal="pop"] { transform: scale(0.9) rotate(-2deg); }
        [data-reveal].is-in { opacity: 1; transform: none; }
        [data-reveal="right"].is-in { transform: rotate(var(--r, 0deg)); }

        /* ---------- How it works: sticky stacking cards ---------- */
        .hp-how { background: transparent; }
        .hp-section-head { display: inline-block; padding: 22px 28px; background: var(--paper); border: var(--line); border-radius: 8px; box-shadow: 8px 8px 0 var(--ink); }
        .hp-stack { display: block; padding-bottom: 40px; }
        .hp-step {
          position: sticky; top: calc(110px + var(--i) * 26px);
          display: grid; grid-template-columns: auto 1fr 300px; align-items: center; gap: 36px;
          min-height: 320px; margin-bottom: 64px; padding: 36px 40px;
          border: var(--line); border-radius: 10px; box-shadow: 10px 10px 0 var(--ink);
        }
        .hp-step-blue { background: var(--blue); }
        .hp-step-pink { background: var(--pink); }
        .hp-step-mint { background: var(--mint); }
        .hp-step-num { font-family: var(--display); font-size: clamp(64px, 9vw, 120px); line-height: 1; -webkit-text-stroke: 3px var(--ink); color: var(--paper); text-shadow: 6px 6px 0 var(--ink); }
        .hp-step-text h3 { margin: 0 0 12px; font-family: var(--display); font-weight: 400; font-size: clamp(26px, 3.2vw, 40px); line-height: 1.1; }
        .hp-step-text p { margin: 0; font-size: 18px; line-height: 1.5; font-weight: 600; max-width: 44ch; }
        .hp-step-art { justify-self: end; width: 100%; }

        /* step illustrations */
        .hp-art { height: 200px; background: var(--paper); border: var(--line); border-radius: 8px; box-shadow: 5px 5px 0 var(--ink); padding: 18px; }
        .hp-art-drop { display: grid; place-items: center; gap: 10px; align-content: center; }
        .hp-art-drop-box { width: 64px; height: 64px; display: grid; place-items: center; background: var(--sun); border: var(--line); border-radius: 6px; animation: hp-hop 1.8s ease-in-out infinite; }
        @keyframes hp-hop { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        .hp-art-file { font-weight: 700; font-size: 14px; padding: 4px 12px; background: var(--mint); border: 2px solid var(--ink); border-radius: 999px; }
        .hp-art-text { display: flex; flex-direction: column; justify-content: center; gap: 12px; }
        .hp-art-text i { display: block; height: 14px; background: #d9d9d9; border: 2px solid var(--ink); border-radius: 3px; }
        .hp-art-text i.hp-art-hl { background: var(--sun); }
        .hp-art-bars { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; }
        .hp-art-bars span { flex: 1; background: var(--blue); border: var(--line); border-radius: 4px 4px 0 0; transform-origin: bottom; animation: hp-grow 2.4s ease-in-out infinite; }
        .hp-art-bars span:nth-child(2n) { background: var(--pink); animation-delay: 0.3s; }
        .hp-art-bars span:nth-child(3n) { background: var(--sun); animation-delay: 0.6s; }
        @keyframes hp-grow { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.7); } }

        /* ---------- About ---------- */
        .hp-about { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 64px; align-items: start; }
        .hp-about-left { position: sticky; top: 130px; padding: 34px; background: var(--paper); border: var(--line); border-radius: 10px; box-shadow: 10px 10px 0 var(--ink); }
        .hp-about-p { margin: 20px 0 0; font-size: 18px; line-height: 1.6; font-weight: 600; max-width: 52ch; }
        .hp-about-left .hp-btn { margin-top: 30px; }
        .hp-about-right { display: grid; gap: 36px; padding: 6px 10px 0 0; }
        .hp-tile { padding: 30px 32px; border: var(--line); border-radius: 10px; box-shadow: 8px 8px 0 var(--ink); transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .hp-tile.is-in:hover { transform: rotate(0deg) translate(-4px, -4px); box-shadow: 12px 12px 0 var(--ink); }
        .hp-tile-sun { background: var(--sun); }
        .hp-tile-pink { background: var(--pink); }
        .hp-tile-mint { background: var(--mint); }
        .hp-tile h3 { margin: 0 0 10px; font-family: var(--display); font-weight: 400; font-size: 26px; }
        .hp-tile p { margin: 0; font-size: 17px; line-height: 1.55; font-weight: 600; max-width: 46ch; }

        /* ---------- CTA ---------- */
        .hp-cta-wrap { max-width: 1240px; margin: 0 auto; padding: 20px 32px 140px; }
        .hp-cta { display: grid; justify-items: start; gap: 8px; padding: 56px; background: var(--pink); border: var(--line); border-radius: 12px; box-shadow: 12px 12px 0 var(--ink); }
        .hp-cta .hp-btn { margin-top: 26px; }

        /* ---------- Footer ---------- */
        .hp-footer { position: relative; background: var(--ink); color: var(--paper); border-top: var(--line); padding: 72px 32px 24px; overflow: hidden; }
        .hp-footer-top { max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 40px; }
        .hp-footer-blurb p { margin: 18px 0 0; max-width: 34ch; line-height: 1.5; font-weight: 600; color: #d0d0d0; }
        .hp-footer-col { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
        .hp-footer-col h4 { margin: 0 0 4px; font-family: var(--display); font-weight: 400; font-size: 18px; color: var(--sun); }
        .hp-footer-col a, .hp-footer-col button { padding: 0; background: none; border: 0; font: inherit; font-weight: 600; color: var(--paper); cursor: pointer; border-bottom: 3px solid transparent; transition: border-color 0.1s ease, color 0.1s ease; }
        .hp-footer-col a:hover, .hp-footer-col button:hover { color: var(--sun); border-color: var(--sun); }
        .hp-wordmark {
          font-family: var(--display); text-align: center; line-height: 0.9; letter-spacing: -0.03em; margin: 64px 0 18px;
          font-size: clamp(64px, 18vw, 260px); color: transparent; -webkit-text-stroke: 3px var(--sun); user-select: none;
          transition: color 0.25s ease;
        }
        .hp-footer:hover .hp-wordmark { color: var(--sun); }
        .hp-footer-bottom { max-width: 1240px; margin: 0 auto; padding-top: 18px; border-top: 3px solid #333; font-weight: 600; font-size: 14px; color: #bdbdbd; }

        /* ---------- Responsive ---------- */
        @media (max-width: 980px) {
          .hp-hero { grid-template-columns: 1fr; gap: 48px; }
          .hp-hero-art { max-width: 400px; }
          .hp-step { grid-template-columns: 1fr; gap: 20px; padding: 26px; min-height: 0; top: calc(96px + var(--i) * 18px); }
          .hp-step-num { font-size: 64px; }
          .hp-step-art { justify-self: stretch; }
          .hp-art { height: 150px; }
          .hp-about { grid-template-columns: 1fr; gap: 48px; }
          .hp-about-left { position: static; }
          .hp-footer-top { grid-template-columns: 1fr 1fr; }
          .hp-footer-blurb { grid-column: 1 / -1; }
        }
        @media (max-width: 768px) {
          /* Header switches to position: sticky at this breakpoint in AppLayout,
             so it already occupies flow space — don't reserve the offset again.
             Just a small top gap is enough. */
          .hp-hero {
            min-height: 100svh;
            padding-top: 16px;
            scroll-margin-top: 16px;
          }
        }
        @media (max-width: 640px) {
          .hp-section { padding: 80px 20px; }
          .hp-hero { padding: 16px 20px 32px; }
          .hp-cta { padding: 32px 24px; }
          .hp-cta-wrap { padding: 10px 20px 90px; }
          .hp-shape-circle { width: 70px; height: 70px; }
          .hp-spinner { width: 96px; height: 96px; right: -10px; }
          .hp-marquee-item { font-size: 20px; }
        }

        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .hp *, .hp *::before, .hp *::after { animation: none !important; transition: none !important; }
          .hp-line > span, .hp-load { transform: none !important; opacity: 1 !important; }
          [data-reveal] { opacity: 1 !important; transform: none !important; }
          .hp-meter span { width: 82%; }
          .hp-shape { transform: none !important; }
        }

        /* ================= Premium neo-brutalist polish ================= */

        .hp {
          --line: 3px solid var(--ink);
          isolation: isolate;
        }

        .hp::before {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          opacity: .12;
          background: linear-gradient(135deg, transparent 0 48%, rgba(255,255,255,.22) 49% 50%, transparent 51%);
          background-size: 38px 38px;
          mix-blend-mode: soft-light;
        }

        .hp-hero, .hp-section, .hp-cta-wrap, .hp-footer,
        .hp-marquee { position: relative; }

        .hp-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          width: fit-content;
          margin: 0 0 18px;
          padding: 9px 14px;
          border: 2px solid var(--ink);
          border-radius: 999px;
          background: var(--paper);
          box-shadow: 4px 4px 0 var(--ink);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .13em;
        }
        .hp-eyebrow-dot {
          width: 9px; height: 9px;
          border: 2px solid var(--ink);
          border-radius: 50%;
          background: var(--mint);
          box-shadow: 0 0 0 4px rgba(47,224,138,.18);
          animation: hp-pulse 1.8s ease-in-out infinite;
        }
        @keyframes hp-pulse {
          0%,100% { box-shadow: 0 0 0 3px rgba(47,224,138,.16); }
          50% { box-shadow: 0 0 0 7px rgba(47,224,138,.06); }
        }
        .hp-scroll-cue {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          margin-top: 25px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .16em;
          opacity: .78;
          transition: opacity .2s ease, transform .2s ease;
        }
        .hp-scroll-cue:hover { opacity: 1; transform: translateY(4px); }
        .hp-scroll-cue-line {
          width: 42px; height: 2px;
          background: var(--ink);
          position: relative;
          overflow: hidden;
        }
        .hp-scroll-cue-line::after {
          content: "";
          position: absolute;
          inset: 0;
          background: var(--pink);
          transform: translateX(-105%);
          animation: hp-cue-sweep 1.8s ease-in-out infinite;
        }
        @keyframes hp-cue-sweep {
          55%,100% { transform: translateX(105%); }
        }

        .hp-h1 { text-wrap: balance; }
        .hp-line > span { will-change: transform; }
        .hp-mark {
          box-decoration-break: clone;
          -webkit-box-decoration-break: clone;
          transition: transform .28s cubic-bezier(.2,.8,.2,1), box-shadow .28s ease;
        }
        .hp-mark:hover {
          transform: translate(-3px,-3px) rotate(-1deg);
          box-shadow: 11px 11px 0 var(--ink);
        }

        .hp-btn {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          transition: transform .22s cubic-bezier(.2,.8,.2,1),
                      box-shadow .22s cubic-bezier(.2,.8,.2,1),
                      background-color .22s ease;
        }
        .hp-btn::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: rgba(255,255,255,.16);
          transform: translateX(-110%) skewX(-18deg);
          transition: transform .45s cubic-bezier(.2,.8,.2,1);
        }
        .hp-btn:hover::before { transform: translateX(110%) skewX(-18deg); }
        .hp-btn:hover { transform: translate(-3px,-3px); }
        .hp-btn:active { transform: translate(4px,4px) scale(.99); }
        .hp-btn:focus-visible { outline-offset: 5px; }

        .hp-report {
          transform: perspective(1000px) rotateY(-5deg) rotateX(2deg);
          transition: transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease;
          box-shadow: 10px 10px 0 var(--ink), 18px 18px 0 rgba(0,0,0,.08);
        }
        .hp-hero-art:hover .hp-report {
          transform: perspective(1000px) rotateY(0) rotateX(0) translateY(-6px);
          box-shadow: 14px 14px 0 var(--ink), 24px 24px 0 rgba(0,0,0,.08);
        }
        .hp-score { transition: transform .25s ease; }
        .hp-report:hover .hp-score { transform: rotate(-3deg) scale(1.06); }
        .hp-chip {
          transition: transform .2s ease, box-shadow .2s ease;
          cursor: default;
        }
        .hp-chip:hover { transform: translateY(-4px) rotate(-2deg); box-shadow: 3px 3px 0 var(--ink); }
        .hp-tip { transition: transform .25s ease; }
        .hp-report:hover .hp-tip { transform: translateY(-3px); }

        .hp-shape { will-change: transform; }
        .hp-shape-star { animation: hp-shape-drift 7s ease-in-out infinite; }
        .hp-shape-circle { animation: hp-shape-drift 9s ease-in-out -2s infinite reverse; }
        .hp-shape-square { animation: hp-shape-turn 12s ease-in-out infinite; }
        @keyframes hp-shape-drift {
          0%,100% { margin-top: 0; }
          50% { margin-top: 16px; }
        }
        @keyframes hp-shape-turn {
          0%,100% { rotate: 0deg; }
          50% { rotate: 12deg; }
        }

        .hp-marquee { box-shadow: 0 8px 0 rgba(0,0,0,.06); }
        .hp-marquee-item { transition: color .2s ease; }
        .hp-marquee:hover .hp-marquee-item { color: var(--paper); }

        .hp-section-head {
          position: relative;
          transition: transform .3s ease, box-shadow .3s ease;
        }
        .hp-section-head:hover {
          transform: translate(-3px,-3px) rotate(-.4deg);
          box-shadow: 11px 11px 0 var(--ink);
        }
        .hp-step {
          transition: box-shadow .3s ease, filter .3s ease;
          transform-origin: center;
        }
        .hp-step:hover {
          box-shadow: 15px 15px 0 var(--ink);
          filter: saturate(1.06);
        }
        .hp-step-num {
          transition: transform .35s cubic-bezier(.2,.8,.2,1);
        }
        .hp-step:hover .hp-step-num { transform: translateY(-7px) rotate(-3deg); }
        .hp-art {
          transition: transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease;
        }
        .hp-step:hover .hp-art {
          transform: translate(-5px,-5px) rotate(1deg);
          box-shadow: 10px 10px 0 var(--ink);
        }
        .hp-art-file { transition: transform .25s ease; }
        .hp-step:hover .hp-art-file { transform: rotate(-4deg) translateY(-2px); }

        .hp-about-left {
          transition: transform .3s ease, box-shadow .3s ease;
        }
        .hp-about-left:hover {
          transform: translateY(-5px);
          box-shadow: 14px 14px 0 var(--ink);
        }
        .hp-tile {
          position: relative;
          overflow: hidden;
          transition: transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s ease;
        }
        .hp-tile::after {
          content: "";
          position: absolute;
          width: 120px; height: 120px;
          right: -58px; top: -58px;
          border: 3px solid var(--ink);
          border-radius: 50%;
          opacity: .12;
          transition: transform .4s ease, opacity .3s ease;
        }
        .hp-tile:hover::after { transform: scale(1.8); opacity: .22; }
        .hp-tile.is-in:hover {
          transform: translate(-5px,-5px) rotate(0deg);
          box-shadow: 13px 13px 0 var(--ink);
        }

        .hp-cta {
          position: relative;
          overflow: hidden;
          transition: transform .35s ease, box-shadow .35s ease;
        }
        .hp-cta::before, .hp-cta::after {
          content: "";
          position: absolute;
          width: 110px; height: 110px;
          border: 3px solid var(--ink);
          border-radius: 50%;
          pointer-events: none;
        }
        .hp-cta::before { right: 8%; top: -62px; }
        .hp-cta::after { right: 16%; bottom: -82px; width: 150px; height: 150px; }
        .hp-cta:hover {
          transform: translateY(-5px);
          box-shadow: 16px 16px 0 var(--ink);
        }
        .hp-cta > * { position: relative; z-index: 1; }

        .hp-footer-col a, .hp-footer-col button {
          position: relative;
          padding-bottom: 4px;
        }
        .hp-footer-col a::after, .hp-footer-col button::after {
          content: "";
          position: absolute;
          left: 0; bottom: 0;
          width: 100%; height: 2px;
          background: var(--pink);
          transform: scaleX(0);
          transform-origin: right;
          transition: transform .25s ease;
        }
        .hp-footer-col a:hover::after, .hp-footer-col button:hover::after {
          transform: scaleX(1);
          transform-origin: left;
        }
        .hp-wordmark { transition: color .35s ease, letter-spacing .45s ease; }
        .hp-footer:hover .hp-wordmark { letter-spacing: .005em; }

        @media (max-width: 980px) {
          .hp-report { transform: none; }
          .hp-scroll-cue { margin-top: 26px; }
          .hp-step:hover { box-shadow: 10px 10px 0 var(--ink); }
        }
        @media (max-width: 640px) {
          .hp-eyebrow { font-size: 9px; letter-spacing: .1em; }
          .hp-scroll-cue { margin-top: 22px; }
          .hp-report { box-shadow: 7px 7px 0 var(--ink); }
          .hp-cta::before { right: -25px; }
          .hp-cta::after { right: 4%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hp-eyebrow-dot, .hp-scroll-cue-line::after,
          .hp-shape-star, .hp-shape-circle, .hp-shape-square { animation: none !important; }
          .hp-report, .hp-btn, .hp-tile, .hp-step, .hp-art,
          .hp-about-left, .hp-cta, .hp-mark { transform: none !important; }
        }

        /* ---------- Contextual button overrides ---------- */

        /* About us button (sits on a white card) */
        .hp-about-left .hp-btn-ink {
          background: var(--sun);
          color: var(--ink);
        }
        .hp-about-left .hp-btn-ink:hover {
          box-shadow: 8px 8px 0 var(--blue);
        }

        /* "Ready to see your gaps?" button (sits on the pink card) */
        .hp-cta .hp-btn-ink {
          background: var(--mint);
          color: var(--ink);
        }
        .hp-cta .hp-btn-ink:hover {
          box-shadow: 10px 10px 0 var(--blue);
        }

      `}</style>
    </div>
  </>
  );
}

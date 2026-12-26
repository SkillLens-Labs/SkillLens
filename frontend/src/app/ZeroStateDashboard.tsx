import React, { useEffect, useRef, useState } from "react";

interface ZeroStatePageProps {
  onNewAnalysis?: () => void;
  /** Send the user to the upload page. */
  onUpload: () => void;
  /** Optional: send the user back to the home page. */
  onHome?: () => void;
}

/* ============================ Scroll hooks ============================ */

function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!els) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root]);
}

function useScrollFx(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      root.current?.style.setProperty("--sy", String(Math.round(y)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [root]);
}

/* ============================== Icons ============================== */

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const Arrow = () => (
  <svg width="18" height="18" {...svgProps}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);
const Lock = () => (
  <svg width="16" height="16" {...svgProps}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);
const Check = () => (
  <svg width="18" height="18" {...svgProps} strokeWidth={4}>
    <polyline className="zs-check-path" points="4 13 10 19 20 6" />
  </svg>
);

/* ======================== Ghost dashboard preview ======================== */

type TabId = "overview" | "skills" | "gaps" | "improve";

const tabs: { id: TabId; label: string; title: string; body: string }[] = [
  {
    id: "overview",
    label: "Overview",
    title: "Your fit score at a glance",
    body: "One score for how well your resume matches the job, with the strongest and weakest areas called out.",
  },
  {
    id: "skills",
    label: "Skills",
    title: "Every skill, matched or not",
    body: "Skills found in your resume, lined up against the ones the job asks for.",
  },
  {
    id: "gaps",
    label: "Gaps",
    title: "What the job wants and you did not show",
    body: "Missing skills and keywords, ranked by how much they matter to the role.",
  },
  {
    id: "improve",
    label: "Improve",
    title: "Recommendations you can act on",
    body: "Specific edits for each gap, plus a ready-made prompt to improve your resume.",
  },
];

const Skel: React.FC<{ w?: string; h?: number; tone?: string }> = ({ w = "100%", h = 14, tone }) => (
  <i className={`zs-skel${tone ? ` zs-skel-${tone}` : ""}`} style={{ width: w, height: h }} />
);

const GhostPanel: React.FC<{ id: TabId }> = ({ id }) => {
  if (id === "overview")
    return (
      <div className="zs-g-overview">
        <div className="zs-g-gauge">
          <span>?</span>
        </div>
        <div className="zs-g-stats">
          {[0, 1, 2].map((i) => (
            <div className="zs-g-stat" key={i}>
              <Skel w="50%" h={12} />
              <Skel w="80%" h={26} tone="sun" />
            </div>
          ))}
        </div>
      </div>
    );
  if (id === "skills")
    return (
      <div className="zs-g-chips">
        {[70, 110, 90, 130, 80, 100, 120, 76, 96, 112].map((w, i) => (
          <Skel key={i} w={`${w}px`} h={32} tone={i % 3 === 0 ? "mint" : i % 3 === 1 ? "blue" : undefined} />
        ))}
      </div>
    );
  if (id === "gaps")
    return (
      <div className="zs-g-rows">
        {[88, 64, 46, 30].map((w, i) => (
          <div className="zs-g-row" key={i}>
            <Skel w="22%" h={16} />
            <div className="zs-g-track"><span style={{ width: `${w}%` }} /></div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="zs-g-improve">
      <div className="zs-g-recs">
        {[0, 1, 2].map((i) => (
          <div className="zs-g-rec" key={i}>
            <Skel w="40%" h={14} tone="pink" />
            <Skel w="90%" h={10} />
            <Skel w="68%" h={10} />
          </div>
        ))}
      </div>
      <div className="zs-g-prompt">
        <Skel w="34%" h={12} />
        <Skel h={10} />
        <Skel w="92%" h={10} />
        <Skel w="76%" h={10} />
      </div>
    </div>
  );
};

/* ============================== Content ============================== */

const needs = [
  { t: "Your resume", b: "A PDF or DOCX file up to 10 MB.", tag: "Required", tone: "blue" },
  { t: "A job description", b: "Upload it or paste the text. Skip it for a resume-only analysis.", tag: "Optional", tone: "pink" },
  { t: "About 10 seconds", b: "That is how long the analysis usually takes.", tag: "Quick", tone: "mint" },
];

const gets = [
  { t: "Fit score", b: "How close your resume is to the job.", c: "sun", r: "-1.5deg" },
  { t: "Skill match", b: "What lines up, side by side.", c: "mint", r: "1.2deg" },
  { t: "Gap list", b: "What is missing, in priority order.", c: "pink", r: "-0.8deg" },
  { t: "Next steps", b: "Edits you can make right away.", c: "blue", r: "1.5deg" },
];

/* ============================== Page ============================== */

export default function ZeroStatePage({ onUpload, onHome }: ZeroStatePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TabId>("overview");

  useReveal(rootRef);
  useScrollFx(rootRef);

  const active = tabs.find((t) => t.id === tab)!;

  const onTabKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === tab);
    if (e.key === "ArrowRight") setTab(tabs[(i + 1) % tabs.length].id);
    if (e.key === "ArrowLeft") setTab(tabs[(i - 1 + tabs.length) % tabs.length].id);
  };

  return (
    <div className="zs" ref={rootRef}>
      {/* ------------------------------ Hero ------------------------------ */}
      <header className="zs-hero">
        <div className="zs-shape zs-shape-a" aria-hidden="true" />
        <div className="zs-shape zs-shape-b" aria-hidden="true" />
        <div className="zs-shape zs-shape-c" aria-hidden="true" />

        <div className="zs-hero-copy">
          <h1 className="zs-h1">
            <span className="zs-line"><span style={{ ["--d" as any]: "0ms" }}>Nothing here Yet.</span></span>
            <span className="zs-line">
  <span
    className="zs-mark"
    style={{ ["--d" as any]: "120ms" }}
  >
    <span style={{ color: "var(--blue)", WebkitTextStroke: "1px var(--ink)" }}>Let's</span>{" "}
    <span style={{ color: "var(--pink)", WebkitTextStroke: "1px var(--ink)" }}>fix</span>{" "}
    <span style={{ color: "var(--sun)", WebkitTextStroke: "1px var(--ink)" }}>that.</span>
  </span>
</span>
          </h1>
          <p className="zs-lead zs-load" style={{ ["--d" as any]: "420ms" }}>
            Your dashboard fills up after your first analysis. Upload a resume and the results will show up here.
          </p>
          <div className="zs-cta-row zs-load" style={{ ["--d" as any]: "560ms" }}>
            <button type="button" className="zs-btn zs-btn-blue" onClick={onUpload}>
              Upload resume <Arrow />
            </button>
            {onHome && (
              <button type="button" className="zs-btn zs-btn-white" onClick={onHome}>
                Back to home
              </button>
            )}
          </div>
        </div>

        <div className="zs-hero-art zs-load zs-load-pop" style={{ ["--d" as any]: "300ms" }}>
          <div className="zs-zero-card">
            <div className="zs-zero-bar"><i /><i /><i /><span>analyses</span></div>
            <div className="zs-zero-body">
              <div className="zs-zero-num">0</div>
              <p>analyses run</p>
            </div>
          </div>
          <span className="zs-sticker" aria-hidden="true">Empty</span>
        </div>
      </header>

      {/* --------------------------- Ghost dashboard --------------------------- */}
      <section className="zs-section zs-preview-sec">
        <div className="zs-head" data-reveal>
          <h2 className="zs-h2">Here is what will show up</h2>
          <p className="zs-sub">A preview of your dashboard. Pick a tab to see what each one holds.</p>
        </div>

        <div className="zs-dash" data-reveal="pop">
          <div className="zs-dash-bar">
            <i /><i /><i />
            <span className="zs-lockpill"><Lock /> Locked until your first analysis</span>
          </div>

          <div className="zs-tabs" role="tablist" aria-label="Dashboard preview" onKeyDown={onTabKey}>
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`zs-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="zs-panel"
                tabIndex={tab === t.id ? 0 : -1}
                className={`zs-tab${tab === t.id ? " is-active" : ""}`}
                onClick={() => setTab(t.id)}
                type="button"
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="zs-dash-body" id="zs-panel" role="tabpanel" aria-labelledby={`zs-tab-${tab}`}>
            <div className="zs-panel" key={tab}>
              <div className="zs-panel-copy">
                <h3>{active.title}</h3>
                <p>{active.body}</p>
              </div>
              <div className="zs-ghost">
                <GhostPanel id={tab} />
              </div>
            </div>
          </div>

          <div className="zs-dash-foot">
            <span>Preview only. Your own results will replace it.</span>
            <button type="button" className="zs-btn zs-btn-sm zs-btn-blue" onClick={onUpload}>
              Unlock with a resume <Arrow />
            </button>
          </div>
        </div>
      </section>

      <div className="zs-band" aria-hidden="true">
        <div className="zs-band-track">
          {[0, 1].map((k) => (
            <div className="zs-band-set" key={k}>
              {["Fit score", "Skill match", "Gap list", "Next steps", "Improvement prompt"].map((t) => (
                <span className="zs-band-item" key={t + k}>
                  {t}
                  <i />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------ What you get ------------------------------ */}
      <section className="zs-section zs-gets">
        <div className="zs-gets-left" data-reveal="left">
          <h2 className="zs-h2">Four things you will get</h2>
          <p className="zs-sub">
            Every analysis ends with answers you can use the same day.
          </p>
        </div>
        <div className="zs-gets-grid">
          {gets.map((g, i) => (
            <div
              key={g.t}
              className={`zs-tile zs-tile-${g.c}`}
              style={{ ["--r" as any]: g.r, ["--d" as any]: `${(i % 2) * 110}ms` }}
              data-reveal="up"
            >
              <h3>{g.t}</h3>
              <p>{g.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ What you need ------------------------------ */}
      <section className="zs-section zs-needs">
        <div className="zs-head zs-head-center" data-reveal>
          <h2 className="zs-h2">Before you upload</h2>
          <p className="zs-sub">Have these ready and you are done in a minute.</p>
        </div>
        <div className="zs-needs-grid">
          {needs.map((n, i) => (
            <div
              key={n.t}
              className={`zs-need zs-need-${n.tone}`}
              style={{ ["--d" as any]: `${i * 120}ms` }}
              data-reveal="up"
            >
              <span className="zs-tick"><Check /></span>
              <span className="zs-need-tag">{n.tag}</span>
              <h3>{n.t}</h3>
              <p>{n.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ CTA ------------------------------ */}
      <section className="zs-cta-wrap">
        <div className="zs-cta" data-reveal="pop">
          <h2 className="zs-h2">Fill this dashboard.</h2>
          <p className="zs-sub">Upload your resume to run your first analysis.</p>
          <button type="button" className="zs-btn zs-btn-ink zs-btn-lg" onClick={onUpload}>
            Upload resume <Arrow />
          </button>
        </div>
      </section>

      <footer className="zs-footer">
        <span>© {new Date().getFullYear()} SkillLens. All rights reserved.</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Back to top
        </button>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Archivo+Black&display=swap');

        html { scroll-behavior: smooth; }
        html, body { margin: 0; padding: 0; height: auto; overflow-x: hidden; overflow-y: auto; }
        #root { height: auto; overflow: visible; }

        .zs {
          --ink: #000; --paper: #fff; --sun: #ffd93d; --blue: #6c8cff; --pink: #ff8fc2; --mint: #2fe08a;
          --line: 3px solid var(--ink);
          --sy: 0;
          --display: 'Archivo Black', 'Archivo', Impact, sans-serif;
          font-family: 'Archivo', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
          color: var(--ink);
          background-color: var(--sun);
          background-image: radial-gradient(#000 1.4px, transparent 1.6px);
          background-size: 22px 22px;
          overflow-x: clip;
          position: relative;
        }
        .zs *, .zs *::before, .zs *::after { box-sizing: border-box; }
        .zs :focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 6px var(--paper); }

        /* ---------- Buttons ---------- */
        .zs-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 10px;
          padding: 14px 26px; font-family: inherit; font-weight: 700; font-size: 16px; color: var(--ink);
          background: var(--paper); border: var(--line); border-radius: 6px; box-shadow: 5px 5px 0 var(--ink);
          cursor: pointer; transition: transform 0.08s ease, box-shadow 0.08s ease; white-space: nowrap;
        }
        .zs-btn:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--ink); }
        .zs-btn:active { transform: translate(5px, 5px); box-shadow: 0 0 0 var(--ink); }
        .zs-btn svg { transition: transform 0.15s ease; }
        .zs-btn:hover svg { transform: translateX(4px); }
        .zs-btn-blue { background: var(--blue); }
        .zs-btn-white { background: var(--paper); }
        .zs-btn-ink { background: var(--ink); color: var(--paper); }
        .zs-btn-ink:hover { box-shadow: 8px 8px 0 var(--pink); }
        .zs-btn-sm { padding: 9px 18px; font-size: 14.5px; box-shadow: 4px 4px 0 var(--ink); }
        .zs-btn-lg { padding: 18px 34px; font-size: 18px; }

        /* ---------- Hero ---------- */
        .zs-hero {
          position: relative; display: grid; grid-template-columns: 1.1fr 0.9fr; align-items: center; gap: 56px;
          max-width: 1240px; margin: 0 auto; padding: 100px 32px 80px; min-height: 92svh;
        }
        .zs-h1 { margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(42px, 6.2vw, 86px); line-height: 1.02; letter-spacing: -0.02em; }
        .zs-line { display: block; overflow: hidden; padding: 2px 0 6px; }
        .zs-line > span { display: inline-block; transform: translateY(110%); animation: zs-rise 0.8s cubic-bezier(0.2, 0.9, 0.25, 1) forwards; animation-delay: var(--d, 0ms); }
        .zs-mark { background: var(--paper); border: var(--line); padding: 0 14px; box-shadow: 8px 8px 0 var(--ink); margin: 6px 0 8px; }
        .zs-lead {
  max-width: 52ch;
  margin: 18px 0 8px;
  font-size: 26px;
  line-height: 1.2;
  font-weight: 900;
  font-stretch: 125%;
  color: var(--ink);
  -webkit-text-stroke: 1.2px var(--paper);
  paint-order: stroke fill;
}
        .zs-cta-row { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 34px; }
        .zs-load { opacity: 0; transform: translateY(24px); animation: zs-in 0.7s ease forwards; animation-delay: var(--d, 0ms); }
        .zs-load-pop { transform: translateY(40px) rotate(4deg) scale(0.92); }
        @keyframes zs-rise { to { transform: translateY(0); } }
        @keyframes zs-in { to { opacity: 1; transform: none; } }

        .zs-hero-art { position: relative; justify-self: center; width: 100%; max-width: 420px; }
        .zs-zero-card { background: var(--paper); border: var(--line); border-radius: 10px; box-shadow: 10px 10px 0 var(--ink); overflow: hidden; animation: zs-bob 5s ease-in-out infinite; }
        @keyframes zs-bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-14px) rotate(1deg); } }
        .zs-zero-bar, .zs-dash-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: var(--pink); border-bottom: var(--line); }
        .zs-zero-bar i, .zs-dash-bar i { width: 13px; height: 13px; background: var(--paper); border: 2px solid var(--ink); border-radius: 50%; }
        .zs-zero-bar span { margin-left: 8px; font-weight: 700; font-size: 14px; }
        .zs-zero-body { padding: 18px 20px 28px; text-align: center; background: repeating-linear-gradient(135deg, transparent 0 14px, rgba(0,0,0,0.05) 14px 16px); }
        .zs-zero-num { font-family: var(--display); font-size: clamp(120px, 20vw, 200px); line-height: 1; color: var(--paper); -webkit-text-stroke: 4px var(--ink); text-shadow: 8px 8px 0 var(--ink); }
        .zs-zero-body p { margin: 0; font-weight: 700; font-size: 18px; }
        .zs-sticker { position: absolute; right: -22px; bottom: -26px; padding: 10px 20px; font-family: var(--display); font-size: 20px; background: var(--mint); border: var(--line); border-radius: 999px; box-shadow: 5px 5px 0 var(--ink); animation: zs-wiggle 3.2s ease-in-out infinite; }
        @keyframes zs-wiggle { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(6deg) scale(1.06); } }

        .zs-shape { position: absolute; border: var(--line); pointer-events: none; }
        .zs-shape-a { width: 64px; height: 64px; left: 3%; top: 40px; background: var(--blue); border-radius: 50%; transform: translateY(calc(var(--sy) * -0.2px)); }
        .zs-shape-b { width: 100px; height: 100px; right: 5%; top: 20px; background: var(--mint); transform: translateY(calc(var(--sy) * 0.2px)) rotate(calc(var(--sy) * 0.1deg)); box-shadow: 5px 5px 0 var(--ink); }
        .zs-shape-c { width: 52px; height: 52px; left: 48%; bottom: 50px; background: var(--pink); border-radius: 50%; transform: translateY(calc(var(--sy) * -0.12px)); }

        /* ---------- Sections ---------- */
        .zs-section { max-width: 1240px; margin: 0 auto; padding: 110px 32px; }
        .zs-head { display: inline-block; margin-bottom: 48px; padding: 22px 28px; background: var(--paper); border: var(--line); border-radius: 8px; box-shadow: 8px 8px 0 var(--ink); }
        .zs-head-center { display: block; width: fit-content; margin-inline: auto; text-align: center; }
        .zs-h2 { margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(32px, 4.6vw, 58px); line-height: 1.06; letter-spacing: -0.02em; }
        .zs-sub { margin: 12px 0 0; font-size: 18px; font-weight: 600; max-width: 52ch; line-height: 1.5; }

        [data-reveal] { opacity: 0; transform: translateY(40px); transition: opacity 0.6s ease, transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1); transition-delay: var(--d, 0ms); }
        [data-reveal="left"] { transform: translateX(-50px); }
        [data-reveal="pop"] { transform: scale(0.92) translateY(30px); }
        [data-reveal].is-in { opacity: 1; transform: none; }
        .zs-tile[data-reveal].is-in { transform: rotate(var(--r, 0deg)); }

        /* ---------- Ghost dashboard ---------- */
        .zs-dash { background: var(--paper); border: var(--line); border-radius: 12px; box-shadow: 12px 12px 0 var(--ink); overflow: hidden; }
        .zs-dash-bar { background: var(--blue); }
        .zs-lockpill { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; font-weight: 700; font-size: 13px; background: var(--paper); border: 2px solid var(--ink); border-radius: 999px; }
        .zs-tabs { display: flex; flex-wrap: wrap; gap: 10px; padding: 16px 20px 0; border-bottom: var(--line); background: #f1f1f1; }
        .zs-tab { padding: 10px 20px; font: 700 15px 'Archivo', sans-serif; color: var(--ink); background: var(--paper); border: var(--line); border-bottom: 0; border-radius: 8px 8px 0 0; cursor: pointer; transform: translateY(3px); transition: background 0.1s ease, transform 0.1s ease; }
        .zs-tab:hover { background: var(--sun); transform: translateY(-1px); }
        .zs-tab.is-active { background: var(--pink); transform: translateY(3px); }
        .zs-dash-body { padding: 32px; min-height: 360px; background: var(--paper); }
        .zs-panel { display: grid; grid-template-columns: 0.8fr 1.2fr; gap: 36px; align-items: center; animation: zs-swap 0.45s cubic-bezier(0.2, 0.9, 0.25, 1); }
        @keyframes zs-swap { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
        .zs-panel-copy h3 { margin: 0 0 12px; font-family: var(--display); font-weight: 400; font-size: 28px; line-height: 1.1; }
        .zs-panel-copy p { margin: 0; font-size: 17px; line-height: 1.55; font-weight: 600; max-width: 40ch; }
        .zs-ghost { padding: 24px; min-height: 260px; display: grid; align-content: center; background: repeating-linear-gradient(135deg, #fafafa 0 12px, #efefef 12px 14px); border: 3px dashed var(--ink); border-radius: 10px; }
        .zs-dash-foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 14px 20px; border-top: var(--line); background: var(--sun); font-weight: 700; font-size: 14.5px; }

        .zs-skel { display: block; background: #d8d8d8; border: 2px solid var(--ink); border-radius: 4px; position: relative; overflow: hidden; }
        .zs-skel::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,0.8) 50%, transparent 70%); transform: translateX(-100%); animation: zs-shine 1.8s ease-in-out infinite; }
        @keyframes zs-shine { to { transform: translateX(100%); } }
        .zs-skel-sun { background: var(--sun); }
        .zs-skel-mint { background: var(--mint); }
        .zs-skel-blue { background: var(--blue); }
        .zs-skel-pink { background: var(--pink); }

        .zs-g-overview { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
        .zs-g-gauge { width: 130px; height: 130px; display: grid; place-items: center; border: var(--line); border-radius: 50%; background: var(--paper); font-family: var(--display); font-size: 54px; box-shadow: 5px 5px 0 var(--ink); animation: zs-wiggle 4s ease-in-out infinite; }
        .zs-g-stats { flex: 1; min-width: 180px; display: grid; gap: 12px; }
        .zs-g-stat { display: grid; gap: 8px; padding: 12px; background: var(--paper); border: 2px solid var(--ink); border-radius: 6px; }
        .zs-g-chips { display: flex; flex-wrap: wrap; gap: 10px; }
        .zs-g-chips .zs-skel { border-radius: 999px; }
        .zs-g-rows { display: grid; gap: 18px; }
        .zs-g-row { display: grid; grid-template-columns: 90px 1fr; align-items: center; gap: 14px; }
        .zs-g-track { height: 20px; background: var(--paper); border: 2px solid var(--ink); border-radius: 4px; overflow: hidden; }
        .zs-g-track span { display: block; height: 100%; background: var(--pink); border-right: 2px solid var(--ink); transform-origin: left; animation: zs-bar 2.6s ease-in-out infinite; }
        @keyframes zs-bar { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.7); } }
        .zs-g-improve { display: grid; gap: 14px; }
        .zs-g-recs { display: grid; gap: 10px; }
        .zs-g-rec, .zs-g-prompt { display: grid; gap: 8px; padding: 12px; background: var(--paper); border: 2px solid var(--ink); border-radius: 6px; }
        .zs-g-prompt { background: var(--sun); border-style: dashed; }

        /* ---------- Marquee band ---------- */
        .zs-band { position: relative; z-index: 2; overflow: hidden; margin: 0 -20px; background: var(--ink); color: var(--sun); border-block: var(--line); transform: rotate(-1.2deg); }
        .zs-band-track { display: flex; width: max-content; animation: zs-scroll 28s linear infinite; }
        .zs-band:hover .zs-band-track { animation-play-state: paused; }
        .zs-band-set { display: flex; flex-shrink: 0; }
        .zs-band-item { display: inline-flex; align-items: center; gap: 28px; padding: 16px 28px 16px 0; font-family: var(--display); font-size: 26px; white-space: nowrap; }
        .zs-band-item i { width: 16px; height: 16px; background: currentColor; transform: rotate(45deg); }
        @keyframes zs-scroll { to { transform: translateX(-50%); } }

        /* ---------- What you get ---------- */
        .zs-gets { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 64px; align-items: start; }
        .zs-gets-left { position: sticky; top: 130px; padding: 34px; background: var(--paper); border: var(--line); border-radius: 10px; box-shadow: 10px 10px 0 var(--ink); }
        .zs-gets-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px 28px; padding-right: 10px; }
        .zs-gets-grid .zs-tile:nth-child(even) { margin-top: 40px; }
        .zs-tile { padding: 28px; border: var(--line); border-radius: 10px; box-shadow: 8px 8px 0 var(--ink); transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .zs-tile.is-in:hover { transform: rotate(0deg) translate(-4px, -4px); box-shadow: 12px 12px 0 var(--ink); }
        .zs-tile-sun { background: var(--sun); } .zs-tile-mint { background: var(--mint); } .zs-tile-pink { background: var(--pink); } .zs-tile-blue { background: var(--blue); }
        .zs-tile h3 { margin: 0 0 10px; font-family: var(--display); font-weight: 400; font-size: 24px; }
        .zs-tile p { margin: 0; font-size: 16.5px; line-height: 1.5; font-weight: 600; }

        /* ---------- What you need ---------- */
        .zs-needs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; }
        .zs-need { position: relative; padding: 70px 26px 28px; border: var(--line); border-radius: 10px; box-shadow: 8px 8px 0 var(--ink); transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.6s ease; }
        .zs-need.is-in:hover { transform: translate(-4px, -4px); box-shadow: 12px 12px 0 var(--ink); }
        .zs-need-blue { background: var(--blue); } .zs-need-pink { background: var(--pink); } .zs-need-mint { background: var(--mint); }
        .zs-need h3 { margin: 12px 0 8px; font-family: var(--display); font-weight: 400; font-size: 24px; }
        .zs-need p { margin: 0; font-size: 16.5px; line-height: 1.5; font-weight: 600; }
        .zs-need-tag { display: inline-block; padding: 3px 12px; font-weight: 700; font-size: 13px; background: var(--paper); border: 2px solid var(--ink); border-radius: 999px; }
        .zs-tick { position: absolute; top: 18px; left: 22px; width: 38px; height: 38px; display: grid; place-items: center; background: var(--paper); border: var(--line); border-radius: 6px; }
        .zs-check-path { stroke-dasharray: 30; stroke-dashoffset: 30; transition: stroke-dashoffset 0.35s ease; }
        .zs-need.is-in .zs-check-path { stroke-dashoffset: 0; transition-delay: 0.5s; }
        .zs-need:hover .zs-tick { background: var(--sun); transform: rotate(-8deg); }
        .zs-tick { transition: background 0.1s ease, transform 0.15s ease; }

        /* ---------- CTA + footer ---------- */
        .zs-cta-wrap { max-width: 1240px; margin: 0 auto; padding: 10px 32px 130px; }
        .zs-cta { display: grid; justify-items: start; gap: 8px; padding: 56px; background: var(--mint); border: var(--line); border-radius: 12px; box-shadow: 12px 12px 0 var(--ink); }
        .zs-cta .zs-btn-ink { background: var(--sun);color: var(--ink);box-shadow: 5px 5px 0 var(--ink);}
        .zs-cta .zs-btn-ink:hover { box-shadow: 8px 8px 0 var(--blue);}
        .zs-footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 22px 32px; background: var(--ink); color: var(--paper); border-top: var(--line); font-weight: 600; font-size: 14.5px; }
        .zs-footer button { padding: 0; background: none; border: 0; border-bottom: 3px solid transparent; font: inherit; font-weight: 700; color: var(--sun); cursor: pointer; transition: border-color 0.1s ease; }
        .zs-footer button:hover { border-color: var(--sun); }

        /* ---------- Responsive ---------- */
        @media (max-width: 980px) {
          .zs-hero { grid-template-columns: 1fr; padding-top: 40px; gap: 70px; }
          .zs-panel { grid-template-columns: 1fr; gap: 24px; }
          .zs-gets { grid-template-columns: 1fr; gap: 48px; }
          .zs-gets-left { position: static; }
          .zs-needs-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .zs-section { padding: 80px 20px; }
          .zs-hero { padding: 32px 20px 80px; }
          .zs-dash-body { padding: 20px; }
          .zs-gets-grid { grid-template-columns: 1fr; }
          .zs-gets-grid .zs-tile:nth-child(even) { margin-top: 0; }
          .zs-cta { padding: 32px 24px; }
          .zs-cta-wrap { padding: 10px 20px 90px; }
          .zs-band-item { font-size: 20px; }
          .zs-lockpill { display: none; }
        }

        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .zs *, .zs *::before, .zs *::after { animation: none !important; transition: none !important; }
          .zs-line > span, .zs-load { transform: none !important; opacity: 1 !important; }
          [data-reveal] { opacity: 1 !important; transform: none !important; }
          .zs-tile[data-reveal] { transform: rotate(var(--r, 0deg)) !important; }
          .zs-check-path { stroke-dashoffset: 0; }
          .zs-shape { transform: none !important; }
        }
      `}</style>
    </div>
  );
}
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type Page = "home" | "input" | "dashboard";

interface AppLayoutProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onNewAnalysis: () => void;
  children: React.ReactNode;
}

const links: { id: Page; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "input", label: "Upload" },
  { id: "dashboard", label: "Dashboard" },
];

export default function AppLayout({
  currentPage,
  onNavigate,
  onNewAnalysis,
  children,
}: AppLayoutProps) {
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<Page, HTMLButtonElement | null>>({
    home: null,
    input: null,
    dashboard: null,
  });

  const [logoSrc, setLogoSrc] = useState("/logo-two-tone.png");
  const [logoFailed, setLogoFailed] = useState(false);
  const [pillReady, setPillReady] = useState(false);

  /* Compact the header once the page scrolls. */
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      headerRef.current?.classList.toggle("is-stuck", window.scrollY > 12);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  /* Slide the highlight block under the active nav link. */
  const placePill = useCallback(() => {
    const nav = navRef.current;
    const el = linkRefs.current[currentPage];
    if (!nav || !el) return;
    nav.style.setProperty("--pill-x", `${el.offsetLeft}px`);
    nav.style.setProperty("--pill-w", `${el.offsetWidth}px`);
    setPillReady(true);
  }, [currentPage]);

  useLayoutEffect(() => {
    placePill();
    window.addEventListener("resize", placePill);
    // Re-measure once web fonts have loaded and changed link widths.
    (document as any).fonts?.ready?.then(placePill);
    return () => window.removeEventListener("resize", placePill);
  }, [placePill]);

  return (
    <div className="sl-app-shell">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&family=Archivo+Black&display=swap');

        .sl-app-shell {
          --ink: #000;
          --paper: #fff;
          --sun: #ffd93d;
          --blue: #6c8cff;
          --pink: #ff8fc2;
          --mint: #2fe08a;
          --line: 3px solid var(--ink);
          --display: 'Archivo Black', 'Archivo', Impact, sans-serif;
          /* Measured height of the header while not stuck. HomePage uses this
             to size its hero so it fits exactly one screen. */
          --header-offset: 68px;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: transparent;
          color: var(--ink);
          font-family: 'Archivo', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        }
        .sl-app-shell *, .sl-app-shell *::before, .sl-app-shell *::after { box-sizing: border-box; }
        .sl-app-shell :focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 6px var(--paper); }

        .sl-main-content { flex: 1; width: 100%; padding-top: 0; }

        /* ==============================
           HEADER: blurred strip + glass capsules
        ============================== */

        .sl-header {
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 8px max(20px, 2.4%) 14px;
          transition: padding 0.25s ease;
        }
        .sl-header.is-stuck { padding-top: 6px; padding-bottom: 12px; }

        /* The blurred background strip. It lives on a pseudo-element so the
           fade-out mask never touches the capsules sitting on top of it. */
        .sl-header::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(255, 217, 61, 0.26), rgba(255, 217, 61, 0.06));
          backdrop-filter: blur(14px) saturate(130%);
          -webkit-backdrop-filter: blur(14px) saturate(130%);
          -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
          mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
        }

        /* Shared glass x brutalist surface */
        .sl-brand-capsule,
        .sl-nav-capsule {
          background: rgba(255, 255, 255, 0.58);
          backdrop-filter: blur(16px) saturate(170%);
          -webkit-backdrop-filter: blur(16px) saturate(170%);
          border: var(--line);
          border-radius: 10px;
          box-shadow: 5px 5px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.75);
          animation: sl-drop 0.7s cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
        }
        @keyframes sl-drop {
          from { opacity: 0; transform: translateY(-34px) rotate(-1.5deg); }
          to { opacity: 1; transform: none; }
        }

        /* ---------- Brand ---------- */
        .sl-brand-capsule {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 4px 14px 4px 4px;
          color: var(--ink);
          font-family: inherit;
          text-align: left;
          cursor: pointer;
          animation-delay: 0.05s;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
        }
        .sl-brand-capsule:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.75); }
        .sl-brand-capsule:active { transform: translate(4px, 4px); box-shadow: 0 0 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.75); }

        .sl-logo-tile {
          width: 36px; height: 36px;
          display: grid; place-items: center;
          flex-shrink: 0;
          background: var(--sun);
          border: var(--line);
          border-radius: 6px;
          box-shadow: 3px 3px 0 var(--ink);
          font-family: var(--display);
          font-size: 18px;
          transition: transform 0.3s cubic-bezier(0.3, 1.7, 0.5, 1), background 0.15s ease;
        }
        .sl-logo-tile img { width: 24px; height: 24px; object-fit: contain; }
        .sl-brand-capsule:hover .sl-logo-tile { transform: rotate(-10deg) scale(1.1); background: var(--pink); }

        .sl-brand-text { display: flex; flex-direction: column; gap: 0; min-width: 0; }
        .sl-brand-name { font-family: var(--display); font-size: 17px; line-height: 1.1; letter-spacing: -0.01em; }
        .sl-brand-tagline {
          display: block;
          max-height: 16px;
          overflow: hidden;
          font-size: 10.5px;
          font-weight: 700;
          line-height: 1.4;
          white-space: nowrap;
          opacity: 0.75;
          transition: max-height 0.25s ease, opacity 0.2s ease;
        }
        .sl-header.is-stuck .sl-brand-tagline { max-height: 0; opacity: 0; }

        /* ---------- Nav ---------- */
        .sl-nav-capsule {
          position: relative;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px;
          animation-delay: 0.15s;
        }
        .sl-nav-pill {
          position: absolute;
          top: 4px; bottom: 4px; left: 0;
          width: var(--pill-w, 0px);
          transform: translateX(var(--pill-x, 0px));
          background: var(--pink);
          border: 2px solid var(--ink);
          border-radius: 6px;
          box-shadow: 3px 3px 0 var(--ink);
          opacity: 0;
          pointer-events: none;
          transition: transform 0.45s cubic-bezier(0.3, 1.5, 0.5, 1), width 0.45s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.2s ease;
        }
        .sl-nav-pill.is-ready { opacity: 1; }

        .sl-nav-link {
          position: relative;
          z-index: 1;
          padding: 7px 16px;
          background: transparent;
          border: 2px solid transparent;
          border-radius: 6px;
          color: var(--ink);
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.12s ease, transform 0.12s ease, border-color 0.12s ease;
        }
        .sl-nav-link:hover:not(.active) { background: rgba(255, 217, 61, 0.75); border-color: var(--ink); transform: translateY(-2px); }
        .sl-nav-link:active { transform: translateY(1px); }
        .sl-nav-link.active { cursor: default; }

        /* ---------- New analysis ---------- */
        .sl-new-analysis {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 8px 16px;
          overflow: hidden;
          background: rgba(0, 0, 0, 0.9);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: var(--paper);
          border: var(--line);
          border-radius: 10px;
          box-shadow: 5px 5px 0 var(--blue);
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          animation: sl-drop 0.7s 0.25s cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
        }
        .sl-new-analysis::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%);
          transform: translateX(-120%);
        }
        .sl-new-analysis:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--sun); }
        .sl-new-analysis:hover::after { transform: translateX(120%); transition: transform 0.6s ease; }
        .sl-new-analysis:active { transform: translate(5px, 5px); box-shadow: 0 0 0 var(--sun); }

        .sl-plus {
          width: 20px; height: 20px;
          display: grid; place-items: center;
          background: var(--sun);
          color: var(--ink);
          border: 2px solid var(--ink);
          border-radius: 5px;
          font-size: 15px;
          font-weight: 800;
          line-height: 1;
          transition: transform 0.3s cubic-bezier(0.3, 1.7, 0.5, 1), background 0.15s ease;
        }
        .sl-new-analysis:hover .sl-plus { transform: rotate(90deg) scale(1.1); background: var(--mint); }

        /* ==============================
           RESPONSIVE
        ============================== */

        @media (max-width: 900px) {
          .sl-brand-tagline { display: none; }
          .sl-nav-link { padding: 7px 12px; }
        }

        @media (max-width: 768px) {
          .sl-header {
            position: sticky;
            flex-wrap: wrap;
            padding: 8px 12px 12px;
            gap: 12px;
          }
          .sl-header.is-stuck { padding-top: 6px; padding-bottom: 10px; }
          .sl-brand-capsule { order: 1; }
          .sl-new-analysis { order: 2; padding: 7px 12px; }
          .sl-nav-capsule { order: 3; flex: 1 1 100%; justify-content: stretch; }
          .sl-nav-link { flex: 1; text-align: center; padding: 7px 6px; }
        }

        @media (max-width: 420px) {
          .sl-brand-text { display: none; }
          .sl-brand-capsule { padding: 4px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .sl-app-shell *, .sl-app-shell *::before, .sl-app-shell *::after {
            animation: none !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* GLOBAL HEADER */}
      <header className="sl-header" ref={headerRef}>
        <button
          type="button"
          className="sl-brand-capsule"
          onClick={() => onNavigate("home")}
          aria-label="SkillLens home"
        >
          <span className="sl-logo-tile">
            {logoFailed ? (
              "S"
            ) : (
              <img
                src={logoSrc}
                alt=""
                onError={() => {
                  if (logoSrc !== "/logo.png") setLogoSrc("/logo.png");
                  else setLogoFailed(true);
                }}
              />
            )}
          </span>
          <span className="sl-brand-text">
            <span className="sl-brand-name">SkillLens</span>
            <span className="sl-brand-tagline">Explainable career intelligence</span>
          </span>
        </button>

        <nav className="sl-nav-capsule" ref={navRef} aria-label="Main navigation">
          <span className={`sl-nav-pill${pillReady ? " is-ready" : ""}`} aria-hidden="true" />
          {links.map((l) => (
            <button
              key={l.id}
              type="button"
              ref={(el) => {
                linkRefs.current[l.id] = el;
              }}
              className={`sl-nav-link${currentPage === l.id ? " active" : ""}`}
              aria-current={currentPage === l.id ? "page" : undefined}
              onClick={() => onNavigate(l.id)}
            >
              {l.label}
            </button>
          ))}
        </nav>

        <button type="button" className="sl-new-analysis" onClick={onNewAnalysis}>
          <span className="sl-plus" aria-hidden="true">+</span>
          <span>New analysis</span>
        </button>
      </header>

      {/* CURRENT PAGE */}
      <main className="sl-main-content">{children}</main>
    </div>
  );
}
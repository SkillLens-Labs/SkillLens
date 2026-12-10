import React from "react";

/* ============================================================
   SKILLLENS — Refined Footer
   Background: Original career illustration
   Typography: Oswald + Inter
   Gradient: Small upper-left corner glow only
   ============================================================ */

const ILLUSTRATION_SRC = "/footer_image.png";

const NAV_LINKS = [
  "Home",
  "Upload Resume",
  "Dashboard",
  "How It Works",
];

const EXPLORE_LINKS = [
  "Discover Your Skills",
  "Identify Skill Gaps",
  "Career Insights",
];

function FooterLink({
  href = "#",
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} className="sl-footer-link">
      {children}
      <span className="sl-footer-arrow">↗</span>
    </a>
  );
}

export default function Footer() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap');

        /* MAIN FOOTER */
        .sl-footer {
          position: relative;
          width: 100%;
          aspect-ratio: 1672 / 941;
          min-height: 580px;
          overflow: hidden;
          isolation: isolate;
          background: #F26A3D;
          font-family: 'Inter', sans-serif;
          color: #FFF5DF;
        }

        /* ORIGINAL ILLUSTRATION */
        .sl-footer__img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center center;
          z-index: -2;
          pointer-events: none;
        }

        /*
          ONLY A SMALL GRADIENT IN THE TOP LEFT.
          The rest of the illustration remains untouched.
        */
        .sl-footer::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          width: 53%;
          height: 44%;
          z-index: -1;
          pointer-events: none;

          background: radial-gradient(
            ellipse at top left,
            rgba(137, 43, 15, 0.24) 0%,
            rgba(137, 43, 15, 0.10) 42%,
            transparent 78%
          );
        }

        /* CONTENT POSITIONING */
        .sl-footer__content {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1440px;
          margin: 0 auto;
          padding: clamp(35px, 4.2vw, 65px)
                   clamp(28px, 5.2vw, 78px) 25px;
          box-sizing: border-box;
        }

        /* THREE-COLUMN CONTENT */
        .sl-footer__top {
          display: grid;
          grid-template-columns: 1.45fr 0.7fr 0.9fr;
          gap: clamp(25px, 4vw, 65px);
          align-items: start;
        }

        /* BRAND */
        .sl-footer__brand {
          font-family: 'Oswald', sans-serif;
          font-size: clamp(2.5rem, 4vw, 3.8rem);
          font-weight: 700;
          letter-spacing: 0.15em;
          line-height: 1;
          margin: 0;
          color: #FFF5DF;
        }

        .sl-footer__tagline {
          font-family: 'Oswald', sans-serif;
          font-size: clamp(0.85rem, 1.2vw, 1.05rem);
          font-weight: 500;
          letter-spacing: 0.19em;
          text-transform: uppercase;
          color: #FFF0D8;
          margin: 13px 0 0;
        }

        .sl-footer__quote {
          font-size: clamp(0.83rem, 1vw, 0.95rem);
          line-height: 1.7;
          font-style: italic;
          font-weight: 400;
          color: rgba(255, 245, 223, 0.95);
          max-width: 340px;
          margin: 17px 0 0;
        }

        /* NAVIGATION HEADINGS */
        .sl-footer__col-title {
          font-family: 'Oswald', sans-serif;
          font-size: 0.95rem;
          font-weight: 600;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #FFF5DF;
          margin: 5px 0 19px;
        }

        .sl-footer__list {
          display: flex;
          flex-direction: column;
          gap: 13px;
          list-style: none;
          padding: 0;
          margin: 0;
        }

        /* LINKS */
        .sl-footer-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #FFF5DF;
          font-size: 0.88rem;
          font-weight: 500;
          text-decoration: none;
          opacity: 0.88;
          transition: opacity 180ms ease, transform 180ms ease;
        }

        .sl-footer-link:hover {
          opacity: 1;
          transform: translateX(4px);
        }

        .sl-footer-arrow {
          opacity: 0;
          font-size: 0.8rem;
          transition: opacity 180ms ease;
        }

        .sl-footer-link:hover .sl-footer-arrow {
          opacity: 1;
        }

        .sl-footer-link:focus-visible {
          outline: 2px solid #FFF5DF;
          outline-offset: 4px;
        }

        /* COPYRIGHT — DIRECTLY BELOW TYPOGRAPHY */
        .sl-footer__bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;

          margin-top: 29px;
          padding-top: 15px;
          border-top: 1px solid rgba(255, 245, 223, 0.30);

          color: #FFF5DF;
          font-size: 0.78rem;
          font-weight: 500;
        }

        .sl-footer__bottom p {
          margin: 0;
          line-height: 1.6;
        }

        /* TABLET */
        @media (max-width: 900px) {
          .sl-footer {
            aspect-ratio: auto;
            min-height: 680px;
          }

          .sl-footer__img {
            object-fit: cover;
            object-position: center bottom;
          }

          .sl-footer__content {
            padding: 42px 35px 25px;
          }

          .sl-footer__top {
            grid-template-columns: 1.3fr 0.8fr;
            gap: 35px;
          }

          .sl-footer__brand-area {
            grid-column: 1 / -1;
          }

          .sl-footer__bottom {
            margin-top: 28px;
          }

          .sl-footer::before {
            width: 65%;
            height: 40%;
          }
        }

        /* MOBILE */
        @media (max-width: 600px) {
          .sl-footer {
            aspect-ratio: auto;
            min-height: 900px;
          }

          /*
            Illustration stays at the bottom.
            Content occupies the clear orange area above it.
          */
          .sl-footer__img {
            top: auto;
            bottom: 0;
            left: 0;
            width: 100%;
            height: auto;
            object-fit: contain;
            object-position: bottom center;
          }

          .sl-footer__content {
            padding: 38px 25px 300px;
          }

          .sl-footer__top {
            grid-template-columns: 1fr 1fr;
            gap: 34px 20px;
          }

          .sl-footer__brand-area {
            grid-column: 1 / -1;
          }

          .sl-footer__brand {
            font-size: 2.8rem;
          }

          .sl-footer__tagline {
            font-size: 0.82rem;
            letter-spacing: 0.13em;
          }

          .sl-footer__quote {
            font-size: 0.85rem;
            max-width: 300px;
          }

          .sl-footer__col-title {
            font-size: 0.88rem;
            letter-spacing: 0.14em;
            margin-bottom: 17px;
          }

          .sl-footer__list {
            gap: 14px;
          }

          .sl-footer-link {
            font-size: 0.78rem;
          }

          .sl-footer__bottom {
            flex-direction: column;
            align-items: flex-start;
            margin-top: 30px;
            padding-top: 15px;
            font-size: 0.72rem;
          }

          .sl-footer::before {
            width: 100%;
            height: 40%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sl-footer-link,
          .sl-footer-arrow {
            transition: none;
          }
        }
      `}</style>

      <footer className="sl-footer" aria-label="SkillLens footer">

        {/* Background artwork */}
        <img
          className="sl-footer__img"
          src={ILLUSTRATION_SRC}
          alt="Career journey illustration showing people developing skills and progressing professionally"
          loading="lazy"
        />

        <div className="sl-footer__content">

          <div className="sl-footer__top">

            {/* BRAND */}
            <div className="sl-footer__brand-area">
              <h2 className="sl-footer__brand">
                SKILLLENS
              </h2>

              <p className="sl-footer__tagline">
                Explainable Career Intelligence
              </p>

              <p className="sl-footer__quote">
                "Your experience holds more potential
                than you think."
              </p>
            </div>

            {/* NAVIGATION */}
            <nav aria-label="Footer navigation">
              <h3 className="sl-footer__col-title">
                Navigation
              </h3>

              <ul className="sl-footer__list">
                {NAV_LINKS.map((label) => (
                  <li key={label}>
                    <FooterLink href="#">
                      {label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </nav>

            {/* EXPLORE */}
            <nav aria-label="Explore SkillLens">
              <h3 className="sl-footer__col-title">
                Explore
              </h3>

              <ul className="sl-footer__list">
                {EXPLORE_LINKS.map((label) => (
                  <li key={label}>
                    <FooterLink href="#">
                      {label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </nav>

          </div>

          {/* COPYRIGHT */}
          <div className="sl-footer__bottom">
            <p>
              © 2026 SkillLens. All rights reserved.
            </p>

            <p>
              Built to help you discover your potential.
            </p>
          </div>

        </div>
      </footer>
    </>
  );
}
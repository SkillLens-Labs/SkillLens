import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AnalysisResult, Recommendation } from "../types/analysis";

const API_BASE = "http://127.0.0.1:8000/api/v1";
const BROWSER_ID_KEY = "skilllens_browser_id";

function getBrowserId(): string {
  let id = localStorage.getItem(BROWSER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(BROWSER_ID_KEY, id);
  }
  return id;
}

interface Props {
  result: AnalysisResult;
  resumeFilename?: string | null;
  onNewAnalysis: () => void;
  onAllRecordsDeleted?: () => void;
}

type R = Record<string, any>;
type Tone = "good" | "warn" | "risk";

const ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const LEARN = new Set(["course", "certification", "learning_resource", "resource", "project", "practical_project"]);
const LVL: Record<string, number> = { low: 0, small: 0, medium: 1, moderate: 1, high: 2, large: 2, critical: 2 };

/** Elements that fade and rise as they scroll into view. */
const REVEAL =
  ".sx-kpis button,.sx-split>.sx-block,.sx-trio>.sx-panel,.sx-cols>.sx-col,.sx-page .sx-panel,.sx-learn article,.sx-reqs article,.sx-plan li,.sx-dir,.sx-prompt,.sx-view>.sx-panel";

const pretty = (v?: string | null) =>
  v ? v.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "n/a";
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const rnd = (v: unknown) => (num(v) ? String(Math.round(v)) : "–");
const tone = (s?: number | null): Tone => (!num(s) ? "warn" : s >= 75 ? "good" : s >= 50 ? "warn" : "risk");
const ptone = (p?: string | null): Tone => {
  const v = String(p ?? "").toLowerCase();
  return v === "critical" || v === "high" ? "risk" : v === "low" ? "good" : "warn";
};
const stone = (s?: string | null): Tone => {
  const v = String(s ?? "").toLowerCase();
  return /^(match|met|full|strong|align|satisf|cover)/.test(v) ? "good" : v.includes("partial") ? "warn" : "risk";
};
const verdict = (s?: number | null) =>
  !num(s) ? "Your resume, read closely." : s >= 75 ? "You are close to the brief." : s >= 50 ? "Half the brief is already on the page." : "The brief and the page barely meet.";
const link = (v: unknown) => {
  try {
    const u = new URL(String(v));
    return u.protocol.startsWith("http") ? u.toString() : null;
  } catch {
    return null;
  }
};

/* ---------- motion helpers ---------- */

/** Counts a number up from zero when it mounts. */
function CountUp({ value }: { value: unknown }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!num(value)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1000);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{num(value) ? Math.round(n) : "–"}</>;
}

/* ---------- small pieces ---------- */

function Ev({ items }: { items?: R[] | null }) {
  if (!items?.length) return null;
  return (
    <div className="sx-ev">
      {items.slice(0, 4).map((e, i) => (
        <blockquote key={e.evidence_id ?? i}>
          {e.text && <p>{e.text}</p>}
          <footer>
            <span>{pretty(e.source_type)}</span>
            {e.section && <span>{pretty(e.section)}</span>}
            {num(e.relevance) && <span>Relevance {Math.round(e.relevance * 100)}%</span>}
          </footer>
        </blockquote>
      ))}
    </div>
  );
}

function Bars({ dims }: { dims: R[] }) {
  return (
    <ul className="sx-bars">
      {dims.map((d) => (
        <li key={d.dimension ?? d.label}>
          <span>{pretty(d.dimension ?? d.label)}</span>
          <i><b className={tone(d.score)} style={{ width: `${Math.max(0, Math.min(100, d.score ?? 0))}%` }} /></i>
          <em>{rnd(d.score)}</em>
        </li>
      ))}
    </ul>
  );
}

function Page({ title, lede, stats, children }: { title: string; lede: string; stats?: [string, string | number, Tone?][]; children: ReactNode }) {
  return (
    <section className="sx-page">
      <header className="sx-ph">
        <div>
          <h2>{title}</h2>
          <p>{lede}</p>
        </div>
        {stats && stats.length > 0 && (
          <dl className="sx-ph__stats">
            {stats.map(([k, v, t]) => (
              <div key={k} className={t}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        )}
      </header>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="sx-empty">{children}</p>;

/* ---------- main ---------- */

export default function SkillLensDashboard({
  result,
  resumeFilename,
  onNewAnalysis,
  onAllRecordsDeleted,
}: Props) {
  const d = result as AnalysisResult & R;
  const [page, setPage] = useState("overview");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [comparison, setComparison] = useState<AnalysisResult | null>(null);
  const [deleteNote, setDeleteNote] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  /* Scroll position feeds the progress bar and the parallax shapes. */
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      rootRef.current?.style.setProperty("--sy", String(Math.round(y)));
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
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
  }, []);

  /* Reveal cards on scroll. Runs again for every dashboard tab. */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(REVEAL));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" },
    );
    els.forEach((el) => {
      const sibs = Array.from(el.parentElement?.children ?? []).filter((c) => c.matches(REVEAL));
      el.style.setProperty("--d", `${Math.min(sibs.indexOf(el), 5) * 80}ms`);
      el.classList.add("sx-rv");
      io.observe(el);
    });
    return () => io.disconnect();
  }, [page]);

  const isMatch = d.analysis_mode === "resume_jd";
  const score: number | undefined = isMatch ? d.scoring?.overall_score : undefined;
  const t = tone(score);
  const resume = d.resume_profile;
  const skills = d.skill_analysis ?? {};
  const xai = (d.xai ?? {}) as Record<string, any>;
  const ats = d.ats_intelligence;
  const quality = d.resume_quality;
  const lang = d.language_quality;
  const career = d.career_intelligence;
  const matched: string[] = skills.matched_skills ?? [];
  const partial: string[] = skills.partial_matches ?? [];
  const missing: string[] = skills.missing_skills ?? [];
  const gaps: R[] = skills.gaps ?? [];
  const total = matched.length + partial.length + missing.length;
  const coverage = total ? Math.round(((matched.length + partial.length * 0.5) / total) * 100) : null;
  const name = resume?.contact?.name;
  const jobTitle = d.job_profile?.job_title;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const bid = getBrowserId();
        const historyResponse = await fetch(
          `${API_BASE}/analyses/history?browser_id=${encodeURIComponent(bid)}`,
        );
        if (!historyResponse.ok) return;
        const historyBody = (await historyResponse.json()) as {
          data: { analysis_id: string; job_title: string | null }[];
        };
        if (cancelled) return;
        const previous = (historyBody.data ?? []).find(
          (item) =>
            item.analysis_id !== d.analysis_id &&
            (item.job_title ?? null) === (jobTitle ?? null),
        );
        if (!previous) return;
        const fullResponse = await fetch(
          `${API_BASE}/analyses/${previous.analysis_id}?browser_id=${encodeURIComponent(bid)}`,
        );
        if (!fullResponse.ok) return;
        const full = (await fullResponse.json()) as { data: AnalysisResult };
        if (!cancelled) setComparison(full.data);
      } catch {
        /* server offline; comparison stays hidden */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [d.analysis_id, jobTitle]);

  async function deleteMyRecords() {
    if (!window.confirm("Delete all your stored analyses? This cannot be undone.")) {
      return;
    }
    try {
      const response = await fetch(
        `${API_BASE}/analyses/history?browser_id=${encodeURIComponent(getBrowserId())}`,
        { method: "DELETE" },
      );
      const body = response.ok
        ? ((await response.json()) as { deleted?: number })
        : null;
      sessionStorage.removeItem("skilllens_last_analysis");
      onAllRecordsDeleted?.();
      setComparison(null);
      setDeleteNote(
        body?.deleted != null
          ? `${body.deleted} analysis record(s) deleted.`
          : "Your records were deleted.",
      );
    } catch {
      setDeleteNote("Could not reach the server. Nothing was deleted.");
    }
  }

  const recs = useMemo(
    () =>
      [...(d.recommendations ?? [])].sort(
        (a: Recommendation, b: Recommendation) =>
          (ORDER[String(a.priority).toLowerCase()] ?? 9) - (ORDER[String(b.priority).toLowerCase()] ?? 9),
      ),
    [d.recommendations],
  );
  const isLearn = (r: Recommendation) => LEARN.has(String(r.type ?? "").toLowerCase());
  const actions = recs.filter((r) => !isLearn(r));
  const learning = recs.filter(isLearn);
  const strengths: string[] = xai.strengths?.length ? xai.strengths : career?.strengths ?? [];
  const weaknesses: string[] = xai.weaknesses?.length ? xai.weaknesses : career?.limitations ?? [];

  const reqs: R[] = (d.job_profile?.metadata?.requirements ?? []) as R[];
  const aligns: R[] = d.matching?.requirement_alignments ?? [];
  const alignById = new Map(aligns.map((a) => [a.requirement_id, a]));
  const reqCount = { good: 0, warn: 0, risk: 0 };
  aligns.forEach((a) => reqCount[stone(a.status)]++);

  const byCategory = useMemo(() => {
    const m = new Map<string, { n: number; pts: number }>();
    reqs.forEach((r) => {
      const a = alignById.get(r.requirement_id);
      if (!a || !r.category) return;
      const c = m.get(r.category) ?? { n: 0, pts: 0 };
      c.n++;
      c.pts += { good: 1, warn: 0.5, risk: 0 }[stone(a.status)];
      m.set(r.category, c);
    });
    return [...m].map(([k, v]) => ({ dimension: k, score: (v.pts / v.n) * 100, n: v.n }));
  }, [reqs, aligns]); // eslint-disable-line react-hooks/exhaustive-deps

  const lvl = (v?: string | null) => LVL[String(v ?? "").toLowerCase()];
  const quickWins = actions.filter((a) => lvl(a.effort) === 0 && (lvl(a.expected_impact) ?? 0) >= 1);
  const matrix = [2, 1, 0].map((imp) => [0, 1, 2].map((eff) => actions.filter((a) => lvl(a.expected_impact) === imp && lvl(a.effort) === eff)));
  const prio = { risk: 0, warn: 0, good: 0 };
  actions.forEach((a) => prio[ptone(a.priority)]++);

  const why = (s: string) => {
    const n = s.toLowerCase();
    const g = gaps.find((x) => x.target_skill_name?.toLowerCase() === n);
    const all = [...(xai.matched_skill_explanations ?? []), ...(xai.partial_match_explanations ?? []), ...(xai.missing_skill_explanations ?? [])];
    const e = all.find((x: R) => x.skill_id?.toLowerCase() === n);
    const req = reqs.find((r) => r.canonical_name?.toLowerCase() === n || r.text?.toLowerCase().includes(n));
    const al = req ? alignById.get(req.requirement_id) : undefined;
    return {
      req: req?.text as string | undefined,
      cat: req?.category as string | undefined,
      text: (g?.rationale ?? e?.explanation ?? al?.rationale ?? "No explanation was returned for this skill.") as string,
      ev: (g?.evidence ?? e?.evidence ?? al?.evidence) as R[] | undefined,
    };
  };

  const groups: { key: string; title: string; sub: string; tone: Tone; items: string[] }[] = [
    { key: "m", title: "On the page", sub: "Clearly shown", tone: "good", items: matched },
    { key: "p", title: "Almost", sub: "Related, not exact", tone: "warn", items: partial },
    { key: "x", title: "Absent", sub: "Asked for, not found", tone: "risk", items: missing },
  ];

  const tiles: [string, string, number | null | undefined, string][] = (
    [
      ["Job match", "Against this role", score, "fit"],
      ["ATS readiness", "Can software parse it", ats?.overall_score, "machine"],
      ["Resume quality", "Does it read well", quality?.overall_score, "machine"],
      ["Skill coverage", "On the page or almost", coverage, "skills"],
    ] as [string, string, number | null | undefined, string][]
  ).filter((x) => num(x[2]));

  const nav: [string, string, number?][] = [
    ["overview", "Overview"],
    ["skills", "Skills", total || undefined],
    ["fit", "Job fit", aligns.length || undefined],
    ["plan", "Action plan", actions.length || undefined],
    ["learning", "Learning", learning.length || undefined],
    ["machine", "ATS & quality"],
    ["profile", "Your profile"],
    ["career", "Career"],
    ["prompt", "Prompt"],
    ...(comparison ? ([["comparison", "Comparison", 1]] as [string, string, number?][]) : []),
  ];

  const go = (id: string) => {
    setPage(id);
    setOpen(null);
    window.scrollTo({ top: 0 });
  };

  async function copy() {
    if (!d.resume_improvement_prompt) return;
    try {
      await navigator.clipboard.writeText(d.resume_improvement_prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const ActionRow = ({ a, i }: { a: Recommendation; i: number }) => (
    <li className={ptone(a.priority)}>
      <span className="sx-plan__n">{i + 1}</span>
      <div>
        <h3>{a.title}</h3>
        <p className="sx-plan__meta">
          <b>{pretty(a.priority)} priority</b>
          {a.effort && <span>Effort: {pretty(a.effort)}</span>}
          {a.expected_impact && <span>Impact: {pretty(a.expected_impact)}</span>}
          {a.target_skill && <span className="sx-tag">{a.target_skill}</span>}
        </p>
        {a.rationale && (
          <details>
            <summary>Why this matters</summary>
            <p>{a.rationale}</p>
            <Ev items={a.evidence as R[]} />
          </details>
        )}
      </div>
    </li>
  );

  return (
    <div className="sx" ref={rootRef}>
      <style>{CSS}</style>

      <div className="sx-progress" aria-hidden="true"><div ref={barRef} /></div>
      <span className="sx-shape sx-shape-a" aria-hidden="true" />
      <span className="sx-shape sx-shape-b" aria-hidden="true" />

      <div className="sx-wrap">
        <header className="sx-bar">
          <span className="sx-bar__label">Analysis for</span>
          <span className="sx-file" title={resumeFilename ?? undefined}>{resumeFilename ?? "Uploaded resume"}</span>
          <button className="sx-btn" type="button" onClick={onNewAnalysis}>New analysis</button>
          <button className="sx-btn" type="button" onClick={() => void deleteMyRecords()}>Delete my records</button>
          {deleteNote && <span className="sx-file" title={deleteNote}>{deleteNote}</span>}
        </header>

        <nav className="sx-tabs" aria-label="Dashboard pages">
          {nav.map(([id, label, n]) => (
            <button key={id} type="button" className={page === id ? "on" : ""} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}>
              {label}
              {n != null && <em>{n}</em>}
            </button>
          ))}
        </nav>

        <main key={page} className="sx-view">
          {/* ===================== OVERVIEW ===================== */}
          {page === "overview" && (
            <>
              <section className={`sx-hero ${t}`}>
                <div className="sx-hero__score" role="img" aria-label={num(score) ? `Job match ${Math.round(score)} out of 100` : "No job match score"}>
                  <span className="sx-hero__num"><CountUp value={score} /></span>
                  <span className="sx-hero__of">out of 100<br />job match</span>
                </div>
                <div className="sx-hero__copy">
                  <p className="sx-hero__file">{name ?? "Your resume"}{jobTitle ? `, against ${jobTitle}` : ""}</p>
                  <h1>{verdict(score)}</h1>
                  <p className="sx-hero__lede">
                    {xai.overall_explanation?.split(/(?<=[.!?])\s+/)[0] ?? (isMatch ? "Here is how your resume lines up with the role." : "Add a job description to get a match score.")}
                  </p>
                  {total > 0 && (
                    <div className="sx-stack" role="img" aria-label={`${matched.length} on the page, ${partial.length} almost, ${missing.length} absent`}>
                      <i className="good" style={{ flexGrow: matched.length }} />
                      <i className="warn" style={{ flexGrow: partial.length }} />
                      <i className="risk" style={{ flexGrow: missing.length }} />
                    </div>
                  )}
                  <div className="sx-tally">
                    <span><b>{matched.length}</b> on the page</span>
                    <span><b>{partial.length}</b> almost</span>
                    <span><b>{missing.length}</b> absent</span>
                  </div>
                </div>
                <aside className="sx-hero__first">
                  <h2>Start here</h2>
                  <p>{actions[0]?.title ?? (missing[0] ? `Show proof of ${missing[0]}` : "No action was returned.")}</p>
                  <button type="button" onClick={() => go("plan")}>Open the action plan</button>
                </aside>
              </section>

              {tiles.length > 0 && (
                <div className="sx-kpis">
                  {tiles.map(([label, note, v, to]) => (
                    <button key={label} type="button" className={tone(v as number)} onClick={() => go(to)}>
                      <strong><CountUp value={v} /></strong>
                      <span><b>{label}</b>{note}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="sx-split">
                <div className="sx-block sx-block--good">
                  <h2>Working for you</h2>
                  <ul>{(strengths.length ? strengths : ["No standout strengths were returned."]).slice(0, 4).map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
                <div className="sx-block sx-block--risk">
                  <h2>Holding you back</h2>
                  <ul>{(weaknesses.length ? weaknesses : missing.slice(0, 3).map((m) => `${m} is missing from your resume.`)).slice(0, 4).map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
              </div>

              {(d.xai as R | undefined)?.shapley_attribution && (
                <div className="sx-panel">
                  <h3>Why this score</h3>
                  <p className="sx-none">
                    Shapley attribution: each requirement&apos;s exact marginal
                    contribution to the overall score, in points. Green bars
                    added points, red bars cost them — the columns sum to your
                    score above.
                  </p>
                  <ul className="sx-shap">
                    {((d.xai as R).shapley_attribution as R).attributions
                      .filter((a: R) => Math.abs(Number(a.shapley_points)) >= 0.05)
                      .sort((a: R, b: R) => Math.abs(Number(b.shapley_points)) - Math.abs(Number(a.shapley_points)))
                      .slice(0, 10)
                      .map((a: R) => {
                        const pts = Number(a.shapley_points);
                        return (
                          <li key={a.requirement_id} className="sx-shap__row">
                            <span style={{ overflowWrap: "anywhere" }}>{a.text ?? a.requirement_id}</span>
                            <i>
                              <b className={pts >= 0 ? "pos" : "neg"} style={{ width: `${Math.min(100, Math.abs(pts) * 2)}%` }} />
                            </i>
                            <em>
                              {pts >= 0 ? "+" : ""}{pts.toFixed(1)}
                            </em>
                          </li>
                        );
                      })}
                  </ul>
                </div>
              )}

              <div className="sx-trio">
                <div className="sx-panel">
                  <h3>Next three moves</h3>
                  {actions.length ? (
                    <ol className="sx-mini">
                      {actions.slice(0, 3).map((a, i) => (
                        <li key={a.recommendation_id ?? i} className={ptone(a.priority)}><i />{a.title}</li>
                      ))}
                    </ol>
                  ) : <p className="sx-none">No actions returned.</p>}
                  <button type="button" className="sx-link" onClick={() => go("plan")}>See all {actions.length}</button>
                </div>
                <div className="sx-panel">
                  <h3>Biggest gaps</h3>
                  {missing.length ? (
                    <div className="sx-chips">
                      {missing.slice(0, 8).map((m) => <span key={m} className="sx-chip risk">{m}</span>)}
                    </div>
                  ) : <p className="sx-none">No missing skills were flagged.</p>}
                  <button type="button" className="sx-link" onClick={() => go("skills")}>Explore skills</button>
                </div>
                <div className="sx-panel">
                  <h3>Who we read</h3>
                  <dl className="sx-facts">
                    <div><dt>Level</dt><dd>{pretty(resume?.seniority)}</dd></div>
                    <div><dt>Experience</dt><dd>{resume?.total_experience != null ? `${resume.total_experience} yrs` : resume?.experience?.length ? `${resume.experience.length} roles` : "n/a"}</dd></div>
                    <div><dt>Skills parsed</dt><dd>{resume?.skills?.length ?? 0}</dd></div>
                    <div><dt>Requirements met</dt><dd>{aligns.length ? `${reqCount.good} of ${aligns.length}` : "n/a"}</dd></div>
                  </dl>
                  <button type="button" className="sx-link" onClick={() => go("profile")}>See parsed profile</button>
                </div>
              </div>
            </>
          )}

          {/* ======================= SKILLS ======================= */}
          {page === "skills" && (
            <Page
              title="Skills"
              lede={total ? `${matched.length} of ${total} required skills are clearly shown.${missing[0] ? ` The largest gap is ${missing[0]}.` : ""} Select any skill for the requirement and evidence behind it.` : "Skill analysis was not included."}
              stats={coverage != null ? [["Coverage", `${coverage}%`, tone(coverage)], ["Absent", missing.length, missing.length ? "risk" : "good"]] : undefined}
            >
              {total > 0 ? (
                <>
                  <p className="sx-hint">Tip: select any skill badge — the drawer shows the requirement behind it, the evidence from your resume, and the exact word pairs the model compared.</p>

                  <div className="sx-cols">
                    {groups.map((g) => (
                      <div key={g.key} className={`sx-col ${g.tone}`}>
                        <div className="sx-col__top">
                          <div><h3>{g.title}</h3><p>{g.sub}</p></div>
                          <strong>{g.items.length}</strong>
                        </div>
                        <div className="sx-chips">
                          {g.items.length ? g.items.map((s) => {
                            const id = `${g.key}:${s}`;
                            return <button key={id} type="button" aria-expanded={open === id} className={open === id ? "on" : ""} onClick={() => setOpen(open === id ? null : id)}>{s}</button>;
                          }) : <p className="sx-none">None returned.</p>}
                        </div>
                      </div>
                    ))}
                  </div>

                  {open && (() => {
                    const [k, ...rest] = open.split(":");
                    const s = rest.join(":");
                    const w = why(s);
                    const g = groups.find((x) => x.key === k)!;
                    return (
                      <div className={`sx-drawer ${g.tone}`} role="region" aria-live="polite">
                        <div className="sx-drawer__top">
                          <h3>{s}</h3>
                          <button type="button" className="sx-btn" onClick={() => setOpen(null)}>Close</button>
                        </div>
                        <dl>
                          {w.req && <div><dt>What the job asks for</dt><dd>{w.req}</dd></div>}
                          {w.cat && <div><dt>Category</dt><dd>{pretty(w.cat)}</dd></div>}
                          <div className="wide"><dt>Why it landed here</dt><dd>{w.text}</dd></div>
                          {(() => {
                            const attr = ((d.xai as R | undefined)?.semantic_attribution as R[] | undefined)?.find(
                              (a) => a.resume_name?.toLowerCase() === s.toLowerCase() || a.job_name?.toLowerCase() === s.toLowerCase(),
                            );
                            if (!attr) return null;
                            return (
                              <div className="wide">
                                <dt>What the model matched on</dt>
                                <dd>
                                  <ul className="sx-attr">
                                    {attr.pairs
                                      .filter((x: R) => Math.abs(Number(x.share)) >= 0.05)
                                      .sort((a: R, b: R) => Math.abs(Number(b.share)) - Math.abs(Number(a.share)))
                                      .slice(0, 4)
                                      .map((x: R, i: number) => (
                                        <li key={i}>
                                          &apos;{x.resume_word}&apos; &times; &apos;{x.job_word}&apos;: {(Number(x.share) * 100).toFixed(0)}% of the similarity
                                        </li>
                                      ))}
                                  </ul>
                                </dd>
                              </div>
                            );
                          })()}
                        </dl>
                        <Ev items={w.ev} />
                      </div>
                    );
                  })()}

                  {byCategory.length > 1 && (
                    <div className="sx-panel">
                      <h3>Coverage by requirement type</h3>
                      <Bars dims={byCategory} />
                    </div>
                  )}

                  {skills.transferable_skills?.length > 0 && (
                    <div className="sx-panel">
                      <h3>Transferable strengths</h3>
                      <p className="sx-none">Not on the job description, but they carry across.</p>
                      <div className="sx-chips">{skills.transferable_skills.map((s: string, i: number) => <span key={i} className="sx-chip">{s}</span>)}</div>
                    </div>
                  )}
                </>
              ) : <Empty>Skill analysis was not included.</Empty>}
            </Page>
          )}

          {/* ======================= JOB FIT ======================= */}
          {page === "fit" && (
            <Page
              title="Job fit"
              lede={aligns.length ? `${reqCount.good} of ${aligns.length} requirements are fully met, ${reqCount.warn} partly, ${reqCount.risk} not yet.` : "No requirement-level alignment was returned. Run an analysis with a job description."}
              stats={aligns.length ? [["Met", reqCount.good, "good"], ["Partial", reqCount.warn, "warn"], ["Unmet", reqCount.risk, "risk"]] : undefined}
            >
              {aligns.length ? (
                <div className="sx-reqs">
                  {aligns.map((a) => {
                    const r = reqs.find((x) => x.requirement_id === a.requirement_id);
                    return (
                      <article key={a.requirement_id} className={stone(a.status)}>
                        <div className="sx-reqs__top">
                          <h3>{r?.text ?? a.requirement_id}</h3>
                          <span className="sx-status">{pretty(a.status)}</span>
                        </div>
                        {r?.category && <span className="sx-tag">{pretty(r.category)}</span>}
                        {a.rationale && <p>{a.rationale}</p>}
                        {a.evidence?.length > 0 && <details><summary>See evidence</summary><Ev items={a.evidence} /></details>}
                      </article>
                    );
                  })}
                </div>
              ) : <Empty>Nothing to compare yet.</Empty>}

              {gaps.length > 0 && (
                <div className="sx-panel">
                  <h3>Gap register</h3>
                  {gaps.map((g) => (
                    <div className="sx-find" key={g.gap_id}>
                      <b>{g.target_skill_name} <span className={`sx-status ${ptone(g.severity ?? g.gap_type)}`}>{pretty(g.severity ?? g.gap_type)}</span></b>
                      {g.rationale}
                    </div>
                  ))}
                </div>
              )}
            </Page>
          )}

          {/* ======================= PLAN ======================= */}
          {page === "plan" && (
            <Page
              title="Action plan"
              lede={actions.length ? `${actions.length} changes, ranked by priority.${quickWins.length ? ` ${quickWins.length} are quick wins: low effort, real impact.` : ""}` : "No action recommendations were returned."}
              stats={actions.length ? [["High", prio.risk, "risk"], ["Medium", prio.warn, "warn"], ["Low", prio.good, "good"]] : undefined}
            >
              {actions.length > 0 && (
                <>
                  {quickWins.length > 0 && (
                    <div className="sx-panel sx-wins">
                      <h3>Quick wins</h3>
                      <ul>{quickWins.slice(0, 4).map((a, i) => <li key={a.recommendation_id ?? i}>{a.title}</li>)}</ul>
                    </div>
                  )}
{(d.xai as R | undefined)?.counterfactuals && (
                    <div className="sx-panel">
                      <h3>What would move your score</h3>
                      <p className="sx-none">Counterfactual re-scoring: the exact projected score if each requirement were fully proven — the delta is what that extra proof is worth.</p>
                      <ul className="sx-cf">
                        {(((d.xai as R).counterfactuals as R).scenarios as R[])
                          .filter((s: R) => s.scenario === "add" && Number(s.score_delta) > 0)
                          .slice(0, 6)
                          .map((s: R) => (
                            <li key={s.requirement_id} className="sx-cf__row">
                              <b>{s.text ?? s.requirement_id}</b>
                              <span>
                                {Number(s.current_score).toFixed(1)} → {Number(s.counterfactual_score).toFixed(1)}
                                <em className="up"> (+{Number(s.score_delta).toFixed(1)})</em>
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                  <div className="sx-panel">
                    <h3>Effort against impact</h3>
                    <div className="sx-matrix" role="table" aria-label="Actions by effort and impact">
                      <span className="ax y">Impact</span>
                      {matrix.map((row, ri) => row.map((cell, ci) => (
                        <div key={`${ri}${ci}`} className={`cell ${ri === 0 && ci === 0 ? "good" : ""} ${cell.length ? "has" : ""}`}>
                          <b>{cell.length}</b>
                          {cell.slice(0, 2).map((a, i) => <small key={i}>{a.title}</small>)}
                        </div>
                      )))}
                      <span className="ax x">Effort, low to high</span>
                    </div>
                  </div>
                  <ol className="sx-plan">{actions.map((a, i) => <ActionRow key={a.recommendation_id ?? i} a={a} i={i} />)}</ol>
                </>
              )}
            </Page>
          )}

          {/* ======================= LEARNING ======================= */}
          {page === "learning" && (
            <Page
              title="Learn and build"
              lede={learning.length ? "Courses, certifications and projects that close the gaps above." : "No courses or projects were returned for this analysis."}
              stats={learning.length ? [["Items", learning.length], ["Projects", learning.filter((l) => String(l.type).includes("project")).length], ["Certs", learning.filter((l) => String(l.type).includes("cert")).length]] : undefined}
            >
              {learning.length > 0 && (
                <div className="sx-learn">
                  {learning.map((l, i) => {
                    const r = l as Recommendation & R;
                    const resources = (r.resources ?? []) as R[];
                    const primary = resources[0];
                    const href = link(primary?.url);
                    const provider = primary?.provider;
                    return (
                      <article key={l.recommendation_id ?? i}>
                        <span>{pretty(l.type)}</span>
                        <h3>{l.title}</h3>
                        <p className="sx-plan__meta">
                          {provider && <span>{provider}</span>}
                          {l.target_skill && <span className="sx-tag">{l.target_skill}</span>}
                          {l.effort && <span>Effort: {pretty(l.effort)}</span>}
                        </p>
                        {l.rationale && <p>{l.rationale}</p>}
                        {href && <a href={href} target="_blank" rel="noreferrer">Open resource</a>}
                        {resources.length > 1 && (
                          <p className="sx-learn__alt">
                            Alternatives: {resources.slice(1, 3).map((res: R) => `${res.title} (${res.provider})`).join("; ")}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </Page>
          )}

          {/* ======================= ATS & QUALITY ======================= */}
          {page === "machine" && (
            <Page
              title="ATS and writing quality"
              lede="ATS readiness is how well tracking software can parse your resume. It is not hiring odds."
              stats={[["ATS", rnd(ats?.overall_score), tone(ats?.overall_score)], ["Quality", rnd(quality?.overall_score), tone(quality?.overall_score)], ["Language", rnd(lang?.overall_score), tone(lang?.overall_score)]]}
            >
              <div className="sx-two">
                {([["ATS readiness", ats], ["Resume quality", quality]] as [string, R | undefined][]).map(([title, data]) => (
                  <div className="sx-panel" key={title}>
                    <div className="sx-panel__top">
                      <h3>{title}</h3>
                      <strong className={tone(data?.overall_score)}>{rnd(data?.overall_score)}</strong>
                    </div>
                    {data?.dimension_scores?.length ? <Bars dims={data.dimension_scores} /> : <p className="sx-none">Not included in this response.</p>}
                    {data?.findings?.map((f: R, i: number) => (
                      <p key={f.finding_id ?? i} className="sx-find"><b>{f.title}</b>{f.explanation}{f.recommendation && <em>Fix: {f.recommendation}</em>}</p>
                    ))}
                  </div>
                ))}
              </div>
              {lang && (
                <div className="sx-panel">
                  <div className="sx-panel__top"><h3>Language review</h3><strong className={tone(lang.overall_score)}>{rnd(lang.overall_score)}</strong></div>
                  {lang.authorship_heuristic?.disclaimer && <p className="sx-none">{lang.authorship_heuristic.disclaimer}</p>}
                  {lang.issues?.length ? lang.issues.map((x: R) => (
                    <div className="sx-find" key={x.issue_id}>
                      <b>{x.title} <span className={`sx-status ${ptone(x.severity)}`}>{pretty(x.severity)}</span></b>
                      {x.explanation}
                      {(x.original_text || x.suggested_text) && (
                        <div className="sx-diff">
                          {x.original_text && <p className="was"><small>Before</small>{x.original_text}</p>}
                          {x.suggested_text && <p className="now"><small>After</small>{x.suggested_text}</p>}
                        </div>
                      )}
                    </div>
                  )) : <p className="sx-none">No language issues were flagged.</p>}
                </div>
              )}
            </Page>
          )}

          {/* ======================= PROFILE ======================= */}
          {page === "profile" && (
            <Page
              title="Your profile, as the system read it"
              lede="If something here is wrong, a parser or recruiter may misread it the same way. Fix it at the source."
              stats={resume ? [["Roles", resume.experience?.length ?? 0], ["Skills", resume.skills?.length ?? 0], ["Projects", resume.projects?.length ?? 0]] : undefined}
            >
              {resume ? (
                <>
                  {/* FIX 3: Join single newlines from PDF extraction, keep paragraph breaks */}
                  {resume.candidate_summary && (
                    <p className="sx-lead">
                      {resume.candidate_summary.replace(/([^\n])\n(?!\n)/g, "$1 ").trim()}
                    </p>
                  )}
                  <div className="sx-two">
                    <div className="sx-panel">
                      <h3>Contact and level</h3>
                      <dl className="sx-facts">
                        <div><dt>Name</dt><dd>{name ?? "Not extracted"}</dd></div>
                        <div><dt>Email</dt><dd>{resume.contact?.email ?? "Not extracted"}</dd></div>
                        <div><dt>Location</dt><dd>{resume.contact?.location ?? "Not extracted"}</dd></div>
                        <div><dt>Seniority</dt><dd>{pretty(resume.seniority)}</dd></div>
                      </dl>
                    </div>
                    <div className="sx-panel">
                      <h3>Skills found</h3>
                      <div className="sx-chips">{resume.skills?.length ? resume.skills.map((s: R, i: number) => <span className="sx-chip" key={i}>{s.display_name}</span>) : <p className="sx-none">None parsed.</p>}</div>
                    </div>
                  </div>
                  {resume.experience?.length > 0 && (
                    <div className="sx-panel">
                      <h3>Experience</h3>
                      <ol className="sx-time">
                        {resume.experience.map((e: R, i: number) => (
                          <li key={i}>
                            <small>{e.start_date ?? "?"} to {e.end_date ?? "?"}</small>
                            <b>{e.role ?? "Role not specified"}</b>
                            <span>{e.company ?? "Company not specified"}</span>
                            {e.description && <p>{e.description}</p>}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <div className="sx-two">
                    {resume.projects?.length > 0 && (
                      <div className="sx-panel">
                        <h3>Projects</h3>
                        {resume.projects.map((p: R, i: number) => (
                          <div className="sx-find" key={i}><b>{p.name ?? "Unnamed project"}</b>{p.description}{p.technologies?.length > 0 && <em>{p.technologies.join(", ")}</em>}</div>
                        ))}
                      </div>
                    )}
                    {(resume.education?.length > 0 || resume.certifications?.length > 0) && (
                      <div className="sx-panel">
                        <h3>Education and certifications</h3>
                        {resume.education?.map((e: R, i: number) => (
                          <div className="sx-find" key={`e${i}`}><b>{e.degree ?? "Degree not specified"}</b>{e.institution}{e.field_of_study ? `, ${e.field_of_study}` : ""}</div>
                        ))}
                        {resume.certifications?.map((c: R, i: number) => (
                          <div className="sx-find" key={`c${i}`}><b>{c.name}</b>{c.issuer}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : <Empty>The parsed resume was not included.</Empty>}
            </Page>
          )}

          {/* ======================= CAREER ======================= */}
          {page === "career" && (
            <Page
              title="Career direction"
              lede={career?.inferred_profile ?? "Career intelligence was not returned."}
              stats={career ? [["Level", pretty(career.experience_level)], ["Directions", career.career_directions?.length ?? 0]] : undefined}
            >
              {career ? (
                <>
                  <div className="sx-two">
                    <div className="sx-panel">
                      <h3>Main domains</h3>
                      <div className="sx-chips">{(career.primary_domains ?? []).map((x: string) => <span className="sx-chip" key={x}>{x}</span>)}</div>
                      {career.transition_analysis && <p>{career.transition_analysis}</p>}
                    </div>
                    <div className="sx-panel">
                      <h3>Fit by direction</h3>
                      {career.career_directions?.length ? <Bars dims={career.career_directions.map((x: R) => ({ dimension: x.role, score: x.fit_score }))} /> : <p className="sx-none">No directions returned.</p>}
                    </div>
                  </div>
                  {career.career_directions?.map((x: R, i: number) => (
                    <article className="sx-dir" key={i}>
                      <strong className={tone(x.fit_score)}>{rnd(x.fit_score)}</strong>
                      <div>
                        <h3>{x.role}</h3>
                        <p>{x.rationale}</p>
                        {x.evidence?.length > 0 && <details><summary>See evidence</summary><Ev items={x.evidence} /></details>}
                      </div>
                    </article>
                  ))}
                </>
              ) : <Empty>Career intelligence was not returned.</Empty>}
            </Page>
          )}

          {/* ======================= PROMPT ======================= */}
          {page === "comparison" && comparison && (() => {
            const before = comparison as AnalysisResult & R;
            const beforeScore = typeof before.scoring?.overall_score === "number" ? before.scoring.overall_score : null;
            const afterScore = typeof score === "number" ? score : null;
            const delta = beforeScore != null && afterScore != null ? afterScore - beforeScore : null;
            const beforeMatched: string[] = before.skill_analysis?.matched_skills ?? [];
            const newlyMatched = matched.filter((s) => !beforeMatched.includes(s));
            const noLongerMatched = beforeMatched.filter((s) => !matched.includes(s));
            const beforeMissing: string[] = before.skill_analysis?.missing_skills ?? [];
            const closedGaps = missing.filter((s) => !beforeMissing.includes(s));
            return (
              <Page
                title="Analysis comparison"
                lede={jobTitle ? `How your resume moved between this analysis and the previous one for ${jobTitle}.` : "How your resume moved since the previous analysis."}
                stats={delta != null ? [
                  ["Before", Math.round(beforeScore!), beforeScore! >= 75 ? "good" : beforeScore! >= 50 ? "warn" : "risk"],
                  ["After", Math.round(afterScore!), afterScore! >= 75 ? "good" : afterScore! >= 50 ? "warn" : "risk"],
                  ["Change", `${delta >= 0 ? "+" : ""}${Math.round(delta)}`, delta >= 0 ? "good" : "risk"],
                ] : undefined}
              >
                <div className="sx-two">
                  <div className="sx-panel">
                    <h3>Skills newly on the page</h3>
                    {newlyMatched.length ? (
                      <div className="sx-chips">{newlyMatched.map((s) => <span key={s} className="sx-chip">{s}</span>)}</div>
                    ) : <p className="sx-none">No new matched skills since the previous analysis.</p>}
                  </div>
                  <div className="sx-panel">
                    <h3>No longer matched</h3>
                    {noLongerMatched.length ? (
                      <div className="sx-chips">{noLongerMatched.map((s) => <span key={s} className="sx-chip risk">{s}</span>)}</div>
                    ) : <p className="sx-none">Nothing lost since the previous analysis.</p>}
                  </div>
                </div>
                {closedGaps.length > 0 && (
                  <div className="sx-panel">
                    <h3>Gaps closed</h3>
                    <div className="sx-chips">{closedGaps.map((s) => <span key={s} className="sx-chip">{s}</span>)}</div>
                  </div>
                )}
              </Page>
            );
          })()}

          {page === "prompt" && (
            <Page title="Improvement prompt" lede="Paste this into any AI chat to revise your resume around the gaps in this analysis.">
              {d.resume_improvement_prompt ? (
                <div className="sx-prompt">
                  <div><span>resume-improvement-prompt.txt</span><button type="button" className="sx-btn" onClick={copy}>{copied ? "Copied" : "Copy prompt"}</button></div>
                  <pre>{d.resume_improvement_prompt}</pre>
                </div>
              ) : <Empty>No improvement prompt was returned.</Empty>}
              <p className="sx-foot">
                Analysis {d.analysis_id} · {pretty(d.analysis_mode)} · schema {d.schema_version} · {d.metadata?.processing_time_ms ?? "n/a"} ms
              </p>
            </Page>
          )}
        </main>
      </div>
    </div>
  );
}

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Archivo+Black&display=swap");

html,
body {
  width: 100%;
  min-height: 100%;
  margin: 0;
  padding: 0;
}

body {
  display: block;
}

#root {
  width: 100%;
  min-height: 100vh;
  max-width: none;
  margin: 0;
  padding: 0;
}

.sx {
  width: 100%;
  min-height: 100vh;
  margin: 0;
}

.sx{--ink:#000;--paper:#fff;--sun:#ffd93d;--blue:#6c8cff;--pink:#ff8fc2;--mint:#2fe08a;--red:#ff5a4d;--mute:#3a3a3a;
--line:3px solid var(--ink);--sy:0;
--d:"Archivo Black","Archivo",Impact,sans-serif;--s:"Archivo",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
position:relative;min-height:100vh;padding:104px 0 80px;color:var(--ink);font:500 15px/1.55 var(--s);
background-color:var(--sun);background-image:radial-gradient(#000 1.4px,transparent 1.6px);background-size:22px 22px;overflow-x:clip}
.sx *,.sx *::before,.sx *::after{box-sizing:border-box}

/* FIX 1: Wrap reset in :where() so it has zero specificity.
   Component classes like .sx-lead, .sx-hero__file, and .sx-empty
   now win and keep their padding. */
.sx :where(h1,h2,h3,p,ul,ol){margin:0;padding:0}

.sx h1,.sx h2,.sx h3{font-family:var(--d);font-weight:400}
.sx a{color:inherit}
.sx :focus-visible{outline:3px solid var(--ink);outline-offset:3px;box-shadow:0 0 0 6px var(--paper)}
.sx .good{--c:var(--mint)}.sx .warn{--c:var(--sun)}.sx .risk{--c:var(--red)}
html{scroll-behavior:smooth}

.sx-wrap{position:relative;z-index:1;max-width:1280px;margin:0 auto;padding:0 clamp(14px,3vw,36px)}
.sx-progress{position:fixed;top:0;left:0;right:0;height:8px;z-index:1100;background:var(--paper);border-bottom:3px solid var(--ink)}
.sx-progress>div{height:100%;background:var(--pink);transform-origin:left;transform:scaleX(0);border-right:3px solid var(--ink)}
.sx-shape{position:fixed;z-index:0;border:var(--line);pointer-events:none}
.sx-shape-a{width:70px;height:70px;left:1.5%;top:240px;background:var(--pink);border-radius:50%;transform:translateY(calc(var(--sy)*-.12px))}
.sx-shape-b{width:60px;height:60px;right:1.5%;top:340px;background:var(--blue);box-shadow:5px 5px 0 var(--ink);transform:translateY(calc(var(--sy)*.1px)) rotate(calc(var(--sy)*.1deg))}

/* ---------- shared surface + motion ---------- */
.sx-panel,.sx-col,.sx-block,.sx-kpis button,.sx-plan li,.sx-reqs article,.sx-learn article,.sx-dir,.sx-drawer,.sx-ph,.sx-bar,.sx-tabs{border:var(--line);border-radius:10px;background:var(--paper)}
.sx-panel,.sx-col,.sx-block,.sx-kpis button,.sx-plan li,.sx-reqs article,.sx-learn article,.sx-dir{box-shadow:6px 6px 0 var(--ink);transition:transform .15s ease,box-shadow .15s ease,background .15s ease}
.sx-panel:hover,.sx-col:hover,.sx-block:hover,.sx-kpis button:hover,.sx-plan li:hover,.sx-reqs article:hover,.sx-learn article:hover,.sx-dir:hover{transform:translate(-3px,-3px);box-shadow:10px 10px 0 var(--ink)}
.sx-rv{opacity:0}
.sx-rv.is-in{opacity:1;animation:sx-rise .65s cubic-bezier(.2,.9,.25,1) backwards;animation-delay:var(--d,0ms)}
@keyframes sx-rise{from{opacity:0;transform:translateY(36px) rotate(.8deg)}to{opacity:1;transform:none}}
@keyframes sx-pop{from{opacity:0;transform:translateY(40px) scale(.96)}to{opacity:1;transform:none}}
@keyframes sx-swap{from{opacity:0;transform:translateX(26px)}to{opacity:1;transform:none}}
.sx-view{animation:sx-swap .45s cubic-bezier(.2,.9,.25,1)}

/* ---------- buttons ---------- */
.sx-btn,.sx-hero__first button{font:700 14px var(--s);padding:10px 20px;color:var(--ink);background:var(--sun);border:var(--line);border-radius:6px;box-shadow:4px 4px 0 var(--ink);cursor:pointer;transition:transform .08s ease,box-shadow .08s ease,background .12s ease}
.sx-btn:hover,.sx-hero__first button:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--ink);background:var(--mint)}
.sx-btn:active,.sx-hero__first button:active{transform:translate(4px,4px);box-shadow:0 0 0 var(--ink)}
.sx-link{align-self:flex-start;margin-top:auto;padding:0;border:0;background:none;font:700 14px var(--s);color:var(--ink);text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px;text-decoration-color:var(--pink);cursor:pointer;transition:text-decoration-color .12s ease,letter-spacing .12s ease}
.sx-link:hover{text-decoration-color:var(--ink);letter-spacing:.02em}

/* ---------- context strip + tabs ---------- */
.sx-bar{display:flex;align-items:center;gap:14px;padding:10px 14px;margin-bottom:20px;box-shadow:6px 6px 0 var(--ink);animation:sx-pop .7s cubic-bezier(.2,.9,.25,1) backwards}
.sx-bar__label{font-weight:700;font-size:13px;flex:none}
/* Filename grows with its text, truncates only if it would overflow the bar. */
.sx-file{
  flex:0 1 auto;
  min-width:0;
  max-width:100%;
  padding:4px 14px;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  font-weight:700;
  background:var(--pink);
  border:2px solid var(--ink);
  border-radius:999px;
  transform:rotate(-1deg);
  width:max-content;
}
.sx-tabs{position:sticky;top:67px;z-index:20;display:flex;width:100%;margin:0 0 34px;overflow-x:auto;box-shadow:6px 6px 0 var(--ink);animation:sx-pop .7s .12s cubic-bezier(.2,.9,.25,1) backwards;scrollbar-width:none}
.sx-tabs::-webkit-scrollbar{display:none}
.sx-tabs button{flex:1 1 auto;display:flex;align-items:center;gap:8px;padding:14px 18px;border:0;border-right:3px solid var(--ink);background:transparent;font:700 14px var(--s);color:var(--ink);cursor:pointer;transition:background .12s ease,color .12s ease}
.sx-tabs button:last-child{border-right:0}
.sx-tabs button:hover:not(.on){background:var(--pink)}
.sx-tabs button.on{background:var(--ink);color:var(--sun)}
.sx-tabs em{font:400 12px var(--d);font-style:normal;padding:1px 8px;border:2px solid currentColor;border-radius:999px;transition:transform .2s cubic-bezier(.3,1.7,.5,1)}
.sx-tabs button:hover em{transform:rotate(-6deg) scale(1.12)}

/* ---------- hero ---------- */
.sx-hero{display:grid;grid-template-columns:minmax(260px,1fr) minmax(0,1.5fr) minmax(220px,.75fr);overflow:hidden;border:var(--line);border-radius:12px;background:var(--paper);box-shadow:12px 12px 0 var(--ink);animation:sx-pop .8s cubic-bezier(.2,.9,.25,1) backwards}
.sx-hero__score{position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:340px;padding:20px 26px;background:var(--c);border-right:var(--line);overflow:hidden}
.sx-hero__score::after{content:"";position:absolute;right:-40px;top:-40px;width:130px;height:130px;border:var(--line);border-radius:50%;background:var(--paper);opacity:.55;animation:sx-drift 6s ease-in-out infinite}
@keyframes sx-drift{0%,100%{transform:translate(0,0)}50%{transform:translate(-14px,16px)}}
.sx-hero__num{position:relative;z-index:1;font:400 clamp(120px,15vw,210px)/.8 var(--d);letter-spacing:-.05em;color:var(--paper);-webkit-text-stroke:4px var(--ink);text-shadow:8px 8px 0 var(--ink)}
.sx-hero__of{position:relative;z-index:1;margin-top:20px;font-weight:700;font-size:14px;line-height:1.3}
.sx-hero__copy{display:flex;flex-direction:column;justify-content:center;gap:16px;padding:clamp(22px,3vw,38px)}
.sx-hero__copy>*{animation:sx-rise .7s cubic-bezier(.2,.9,.25,1) backwards}
.sx-hero__copy>:nth-child(1){animation-delay:.25s}.sx-hero__copy>:nth-child(2){animation-delay:.35s}.sx-hero__copy>:nth-child(3){animation-delay:.45s}.sx-hero__copy>:nth-child(4){animation-delay:.55s}.sx-hero__copy>:nth-child(5){animation-delay:.65s}

/* FIX 2: Name pill — smaller radius, more horizontal room,
   and overflow-wrap:anywhere so two-line pills don't cut letters. */
.sx-hero__file{
  align-self:flex-start;
  max-width:100%;
  padding:6px 18px;
  background:var(--pink);
  border:2px solid var(--ink);
  border-radius:18px;
  font-weight:700;
  font-size:14px;
  line-height:1.35;
  overflow-wrap:anywhere;
  transform:rotate(-1.5deg);
}

.sx-hero h1{font-size:clamp(30px,4vw,54px);line-height:1.04;letter-spacing:-.025em;max-width:16ch}
.sx-hero__lede{max-width:58ch;font-weight:600}
.sx-stack{display:flex;height:22px;border:var(--line);border-radius:4px;overflow:hidden;background:var(--paper)}
.sx-stack i{flex-basis:0;min-width:0;background:var(--c);border-right:3px solid var(--ink);transform-origin:left;animation:sx-grow 1s .7s cubic-bezier(.2,.9,.25,1) backwards}
.sx-stack i:last-child{border-right:0}
@keyframes sx-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.sx-tally{display:flex;flex-wrap:wrap;gap:8px}
.sx-tally span{padding:4px 12px;border:2px solid var(--ink);border-radius:999px;background:var(--paper);font-weight:700;font-size:13px;transition:transform .15s cubic-bezier(.3,1.6,.5,1),background .12s ease}
.sx-tally span:hover{transform:rotate(-3deg) scale(1.06);background:var(--sun)}
.sx-tally b{font:400 17px var(--d);margin-right:4px}
.sx-hero__first{display:flex;flex-direction:column;gap:12px;padding:26px 24px;background:var(--blue);border-left:var(--line)}
.sx-hero__first h2{font:700 13px var(--s)}
.sx-hero__first p{font:400 24px/1.15 var(--d);letter-spacing:-.01em}
.sx-hero__first button{margin-top:auto;align-self:flex-start;background:var(--paper)}
.sx-hero__first button:hover{background:var(--sun)}

/* ---------- overview blocks ---------- */
.sx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:22px;margin-top:40px}
.sx-kpis button{display:flex;align-items:center;gap:16px;padding:18px;text-align:left;cursor:pointer;color:var(--ink);font:500 13px var(--s)}
.sx-kpis button:hover{background:#fff7cf}
.sx-kpis strong{flex:none;min-width:76px;padding:8px 10px;text-align:center;font:400 40px/1 var(--d);letter-spacing:-.04em;background:var(--c);border:var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--ink);transition:transform .2s cubic-bezier(.3,1.7,.5,1)}
.sx-kpis button:hover strong{transform:rotate(-5deg) scale(1.08)}
.sx-kpis b{display:block;font:400 18px var(--d)}
.sx-split{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:40px;align-items:start}
.sx-block{padding:28px 30px}
.sx-block--good{background:var(--mint)}.sx-block--risk{background:#ffb3a9}
.sx-block h2{font-size:28px;letter-spacing:-.02em;margin-bottom:14px}
.sx-block ul{list-style:none;display:grid;gap:10px}
.sx-block li{position:relative;padding-left:20px;font-weight:600}
.sx-block li::before{content:"";position:absolute;left:0;top:.55em;width:9px;height:9px;background:var(--ink);transition:transform .2s ease}
.sx-block li:hover::before{transform:rotate(45deg) scale(1.3)}
.sx-trio{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:34px;align-items:start}
.sx-trio .sx-panel{display:flex;flex-direction:column;gap:16px}

/* ---------- panels, chips, lists ---------- */
.sx-panel{display:grid;gap:18px;align-content:start;padding:24px}
.sx-panel>h3,.sx-panel__top h3{font-size:24px;letter-spacing:-.015em}
.sx-panel__top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}
.sx-panel__top strong,.sx-dir strong{flex:none;min-width:84px;padding:8px 10px;text-align:center;font:400 44px/1 var(--d);letter-spacing:-.04em;background:var(--c,var(--paper));border:var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--ink)}
.sx-none,.sx-empty{color:var(--mute);font-weight:600}
.sx-empty{padding:24px;border:3px dashed var(--ink);border-radius:10px;background:var(--paper)}
.sx-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
.sx-chips button{font:700 13px var(--s);padding:5px 13px;color:var(--ink);background:var(--paper);border:2px solid var(--ink);border-radius:999px;cursor:pointer;transition:transform .12s ease,background .12s ease,box-shadow .12s ease;width:max-content;max-width:100%;overflow-wrap:anywhere;text-align:left}
.sx-chips button:hover{background:var(--sun);transform:translateY(-3px);box-shadow:0 3px 0 var(--ink)}
.sx-chips button.on{background:var(--ink);color:var(--sun)}
/* Chips size to their label instead of being squeezed by the grid. */
.sx-chip{padding:5px 13px;border:2px solid var(--ink);border-radius:999px;font-weight:700;font-size:13px;background:var(--paper);transition:transform .12s ease;width:max-content;max-width:100%;overflow-wrap:anywhere;display:inline-block}
.sx-chip:hover{transform:rotate(-3deg) scale(1.05)}
.sx-chip.risk{background:var(--red)}
.sx-mini{list-style:none;display:grid;gap:10px}
.sx-mini li{display:flex;gap:10px;font-weight:600}
.sx-mini i{flex:none;width:14px;height:14px;margin-top:5px;background:var(--c);border:2px solid var(--ink)}
.sx-facts{display:grid;gap:10px;margin:0}
.sx-facts div{display:flex;justify-content:space-between;gap:12px;padding-bottom:8px;border-bottom:2px solid var(--ink)}
.sx-facts dt{color:var(--mute);font-weight:600}.sx-facts dd{margin:0;font-weight:700;text-align:right;overflow-wrap:anywhere}
.sx-tag{display:inline-block;padding:0 9px;background:var(--sun);color:var(--ink);font-weight:700;border:2px solid var(--ink);border-radius:4px;max-width:100%;overflow-wrap:anywhere}

/* ---------- page header ---------- */
.sx-page>*+*{margin-top:26px}
.sx-ph{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;padding:24px 28px;box-shadow:8px 8px 0 var(--ink)}
.sx-ph h2{font-size:clamp(32px,4.8vw,60px);line-height:1;letter-spacing:-.025em;max-width:18ch}
.sx-ph p{margin-top:12px;max-width:62ch;color:var(--mute);font-size:16px;font-weight:600}
.sx-ph__stats{display:flex;margin:0;border:var(--line);border-radius:8px;overflow:hidden;background:var(--paper)}
.sx-ph__stats div{min-width:92px;padding:10px 18px;border-right:var(--line);background:var(--c,var(--paper));transition:background .12s ease,transform .15s ease}
.sx-ph__stats div:last-child{border-right:0}
.sx-ph__stats div:hover{transform:translateY(-3px)}
.sx-ph__stats dt{font-size:12px;font-weight:700}
.sx-ph__stats dd{margin:0;font:400 32px/1.05 var(--d);letter-spacing:-.03em}

/* FIX 3: Summary card — padding now wins (thanks to :where reset),
   white-space:pre-line keeps paragraph breaks but collapses extra spaces.
   The JSX side also joins single PDF newlines. */
.sx-lead{
  padding:24px 28px;
  font:700 20px/1.5 var(--s);
  max-width:70ch;
  background:var(--paper);
  border:var(--line);
  border-radius:10px;
  box-shadow:6px 6px 0 var(--ink);
  white-space:pre-line;
  overflow-wrap:anywhere;
}

/* ---------- skills ---------- */
.sx-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;align-items:start}
.sx-col{display:flex;flex-direction:column;overflow:hidden}
.sx-col__top{display:flex;justify-content:space-between;align-items:flex-start;padding:16px 20px;background:var(--c);border-bottom:var(--line)}
.sx-col h3{font-size:24px;letter-spacing:-.015em}.sx-col__top p{font-size:13px;font-weight:600}
.sx-col__top strong{font:400 52px/.85 var(--d);letter-spacing:-.04em}
.sx-col .sx-chips{padding:18px 20px 22px}
.sx-drawer{display:grid;gap:14px;padding:24px;border-left:16px solid var(--c);box-shadow:8px 8px 0 var(--ink);animation:sx-pop .45s cubic-bezier(.3,1.4,.5,1)}
.sx-drawer__top{display:flex;justify-content:space-between;align-items:center;gap:12px}
.sx-drawer h3{font-size:30px;letter-spacing:-.02em;overflow-wrap:anywhere}
.sx-drawer dl{display:grid;grid-template-columns:1fr 1fr;gap:12px 28px;margin:0}.sx-drawer .wide{grid-column:1/-1}
.sx-drawer dt{font:700 12px var(--s);color:var(--mute)}.sx-drawer dd{margin:2px 0 0;font-weight:500;overflow-wrap:anywhere}
.sx-ev{display:grid;gap:8px}
.sx-ev blockquote{margin:0;padding:10px 14px;border:2px solid var(--ink);border-left:8px solid var(--ink);background:#fff7cf;font-size:13.5px}
.sx-ev footer{display:flex;flex-wrap:wrap;gap:2px 14px;margin-top:6px;color:var(--mute);font-size:12px;font-weight:600}
.sx-bars{list-style:none;display:grid;gap:12px}
.sx-bars li{display:grid;grid-template-columns:minmax(90px,150px) 1fr 34px;gap:12px;align-items:center;font-weight:700;font-size:13px}
.sx-bars i{display:block;height:18px;border:2px solid var(--ink);border-radius:4px;background:var(--paper);overflow:hidden}
.sx-bars b{display:block;height:100%;background:var(--c);border-right:2px solid var(--ink);transform-origin:left;transition:transform .9s .2s cubic-bezier(.2,.9,.25,1)}
.sx-rv:not(.is-in) .sx-bars b{transform:scaleX(0)}
.sx-bars em{font:400 16px var(--d);font-style:normal;text-align:right}

/* ---------- fit ---------- */
.sx-reqs{display:grid;gap:22px;align-items:start}
.sx-reqs article{display:grid;gap:8px;padding:18px 22px;border-left:16px solid var(--c)}
.sx-reqs__top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.sx-reqs h3{font:400 18px/1.3 var(--d);overflow-wrap:anywhere}
.sx-status{flex:none;padding:2px 10px;border:2px solid var(--ink);border-radius:999px;background:var(--c);color:var(--ink);font:700 12px var(--s);width:max-content;max-width:100%;overflow-wrap:anywhere}
.sx-reqs .sx-tag{width:max-content}
.sx-find{display:grid;gap:4px;padding:12px 0;border-top:2px solid var(--ink);font-size:14px;font-weight:500;overflow-wrap:anywhere}
.sx-find b{font-weight:700}
.sx-find em{font-style:normal;font-weight:700;color:#1f2bd1}

/* ---------- plan ---------- */
.sx-wins{background:var(--sun)}
.sx-wins ul{margin:0;padding-left:20px;display:grid;gap:6px;font-weight:700}
.sx-matrix{display:grid;grid-template-columns:28px repeat(3,1fr);gap:8px}
.sx-matrix .cell{display:grid;align-content:start;gap:3px;min-height:92px;padding:10px;border:2px solid var(--ink);border-radius:6px;background:var(--paper);transition:transform .15s ease,background .15s ease}
.sx-matrix .cell.has{background:var(--pink)}.sx-matrix .cell.good.has{background:var(--mint)}
.sx-matrix .cell.has:hover{transform:translateY(-4px) rotate(-1deg)}
.sx-matrix .cell b{font:400 28px/1 var(--d)}
.sx-matrix small{display:-webkit-box;overflow:hidden;font-size:12px;font-weight:600;line-height:1.3;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sx-matrix .ax{font:700 12px var(--s);color:var(--mute)}
.sx-matrix .y{grid-row:1/4;writing-mode:vertical-rl;transform:rotate(180deg);text-align:center}
.sx-matrix .x{grid-column:2/5;text-align:center}
.sx-plan{list-style:none;display:grid;gap:24px}
.sx-plan li{display:grid;grid-template-columns:96px 1fr;overflow:hidden}
.sx-plan__n{display:grid;place-items:center;background:var(--c);border-right:var(--line);font:400 54px var(--d);letter-spacing:-.04em;transition:transform .2s cubic-bezier(.3,1.7,.5,1)}
.sx-plan li:hover .sx-plan__n{transform:scale(1.15) rotate(-4deg)}
.sx-plan li>div{display:grid;gap:8px;padding:20px 24px;min-width:0}
.sx-plan h3{font-size:21px;line-height:1.2;letter-spacing:-.01em;overflow-wrap:anywhere}
.sx-plan__meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;font-weight:600;color:var(--mute)}.sx-plan__meta b{color:var(--ink)}
.sx details summary{width:max-content;cursor:pointer;font-weight:700;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px;text-decoration-color:var(--pink);transition:text-decoration-color .12s ease}
.sx details summary:hover{text-decoration-color:var(--ink)}
.sx details[open] summary{margin-bottom:8px}
.sx details[open]>*:not(summary){animation:sx-swap .3s ease}

/* ---------- learning ---------- */
.sx-learn{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:26px;align-items:start}
.sx-learn article{display:flex;flex-direction:column;gap:10px;padding:22px;background:var(--blue)}
.sx-learn article:nth-child(3n+2){background:var(--pink)}.sx-learn article:nth-child(3n){background:var(--mint)}
.sx-learn article:hover{transform:translate(-3px,-3px) rotate(-1deg)}
.sx-learn span{width:max-content;max-width:100%;padding:2px 12px;background:var(--paper);border:2px solid var(--ink);border-radius:999px;font-weight:700;font-size:13px;overflow-wrap:anywhere}
.sx-learn h3{font-size:23px;line-height:1.12;letter-spacing:-.015em;overflow-wrap:anywhere}
.sx-learn a{margin-top:auto;align-self:flex-start;padding:7px 14px;background:var(--paper);border:var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--ink);font-weight:700;text-decoration:none;transition:transform .08s ease,box-shadow .08s ease}
.sx-learn a:hover{transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink)}
.sx .sx-learn p{margin:0}

/* ---------- machine / profile / career / prompt ---------- */
/* Panels sit at their natural height instead of stretching to the tallest sibling. */
.sx-two{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}
.sx-diff{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sx-diff p{padding:10px 12px;border:2px solid var(--ink);border-radius:6px;font-size:13.5px;overflow-wrap:anywhere}
.sx-diff small{display:block;font-weight:700;color:var(--mute)}
.sx-diff .now{background:var(--mint)}.sx-diff .was{background:#ffb3a9}
.sx-time{list-style:none;margin:0;padding:0;display:grid}
.sx-time li{position:relative;display:grid;gap:2px;padding:14px 0 14px 24px;border-left:4px solid var(--ink)}
.sx-time li::before{content:"";position:absolute;left:-11px;top:19px;width:18px;height:18px;background:var(--sun);border:3px solid var(--ink);transition:transform .2s cubic-bezier(.3,1.7,.5,1),background .12s ease}
.sx-time li:hover::before{transform:rotate(45deg) scale(1.2);background:var(--pink)}
.sx-time small{color:var(--mute);font-weight:700}.sx-time b{font:400 20px var(--d);overflow-wrap:anywhere}
.sx-dir{display:grid;grid-template-columns:100px 1fr;gap:20px;align-items:start;padding:20px 24px}
.sx-dir h3{font-size:22px;overflow-wrap:anywhere}
.sx-prompt{overflow:hidden;border:var(--line);border-radius:10px;background:var(--ink);color:#e6e6e6;box-shadow:10px 10px 0 var(--blue)}
.sx-prompt>div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:3px solid #333;font:700 13px ui-monospace,Consolas,monospace;color:var(--sun)}
.sx-prompt pre{margin:0;max-height:520px;overflow:auto;padding:24px;font:13px/1.8 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.sx-foot{display:inline-block;padding:6px 12px;background:var(--paper);border:2px solid var(--ink);border-radius:6px;font-size:12px;font-weight:700;overflow-wrap:anywhere}

/* ---------- XAI explanation panels ---------- */
.sx-shap{list-style:none;display:grid;gap:10px}
.sx-shap__row{display:grid;grid-template-columns:minmax(120px,320px) 1fr 64px;gap:10px;align-items:center;font-weight:600;font-size:13px}
.sx-shap__row span{overflow-wrap:anywhere}
.sx-shap__row i{display:block;height:16px;border:2px solid var(--ink);border-radius:4px;background:#fff;overflow:hidden;transition:transform .2s cubic-bezier(.3,1.7,.5,1)}
.sx-shap__row:hover i{transform:scaleY(1.25)}
.sx-shap__row b{display:block;height:100%;border-right:2px solid var(--ink)}
.sx-shap__row b.pos{background:var(--mint)}
.sx-shap__row b.neg{background:var(--red)}
.sx-shap__row em{font-style:normal;text-align:right;font-weight:700}
.sx-cf{list-style:none;display:grid;gap:8px}
.sx-cf__row{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;font-weight:600;font-size:13px}
.sx-cf__row b{font-family:var(--d);font-weight:400;font-size:15px;overflow-wrap:anywhere}
.sx-cf__row em{font-style:normal;font-weight:700;color:#1f2bd1}
.sx-attr{margin:4px 0 0;padding-left:18px}
.sx-attr li{font-weight:500}
.sx-attr li::marker{color:var(--mute)}
.sx-learn__alt{margin:0;font-size:12.5px;font-weight:600}
.sx-hint{display:inline-block;width:max-content;max-width:100%;padding:6px 14px;border:2px solid var(--ink);border-radius:999px;background:var(--blue);font-weight:700;font-size:13px;overflow-wrap:anywhere;transform:rotate(-.6deg);box-shadow:3px 3px 0 var(--ink)}

/* ---------- responsive ---------- */
@media(max-width:1100px){.sx-shape{display:none}}
@media(max-width:1000px){
 .sx-hero{grid-template-columns:1fr}
 .sx-hero__score{min-height:240px;border-right:0;border-bottom:var(--line)}
 .sx-hero__first{border-left:0;border-top:var(--line)}
 .sx-cols,.sx-two,.sx-split,.sx-trio{grid-template-columns:1fr}
 .sx-diff,.sx-drawer dl{grid-template-columns:1fr}
}
@media(max-width:768px){.sx{padding-top:24px}.sx-tabs{position:static}}
@media(max-width:640px){
 .sx-bar__label{display:none}
 .sx-bar{flex-wrap:wrap}
 .sx-plan li{grid-template-columns:60px 1fr}.sx-plan__n{font-size:32px}
 .sx-dir{grid-template-columns:1fr}
 .sx-ph{padding:18px}
}

@media(prefers-reduced-motion:reduce){
 html{scroll-behavior:auto}
 .sx *,.sx *::before,.sx *::after{animation:none!important;transition:none!important}
 .sx-rv{opacity:1}
 .sx-shape{transform:none}
}
`;
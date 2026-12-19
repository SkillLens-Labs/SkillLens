import React, { useState, useRef, useCallback, useEffect } from "react";

/* ============================== Types ============================== */

interface UploadedFile {
  name: string;
  size: number;
  file: File;
}

interface DropZoneProps {
  label: string;
  sublabel: string;
  accept: string;
  file: UploadedFile | null;
  error: string | null;
  onFile: (f: File) => void;
  onRemove: () => void;
  compact?: boolean;
}

/* ============================== Icons ============================== */

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const UploadIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} {...iconProps}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const FileIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} {...iconProps}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const XIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} {...iconProps} strokeWidth={3.2}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const ArrowIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

/* ============================ Background ============================ */

const Backdrop: React.FC = () => (
  <div className="nb-backdrop" aria-hidden="true">
    <span className="nb-shape nb-shape-a"><i /></span>
    <span className="nb-shape nb-shape-b"><i /></span>
    <span className="nb-shape nb-shape-c"><i /></span>
  </div>
);

/* ============================ Drop Zone ============================ */

const DropZone: React.FC<DropZoneProps> = ({
  label,
  sublabel,
  accept,
  file,
  error,
  onFile,
  onRemove,
  compact = false,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) onFile(f);
    },
    [onFile],
  );

  if (file) {
    return (
      <div className="nb-file">
        <div className="nb-file-icon">
          <FileIcon />
        </div>
        <div className="nb-file-meta">
          <div className="nb-file-name">{file.name}</div>
          <div className="nb-file-size">
            {(file.size / 1024 / 1024).toFixed(2)} MB, ready
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          title="Remove file"
          aria-label="Remove file"
          className="nb-btn nb-btn-icon"
        >
          <XIcon />
        </button>
      </div>
    );
  }

  return (
    <div className="nb-zone-wrap">
      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        className={`nb-zone${dragOver ? " is-over" : ""}${compact ? " is-compact" : ""}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div className="nb-zone-icon">
          <UploadIcon size={compact ? 16 : 20} />
        </div>
        <div className="nb-zone-label">{label}</div>
        <div className="nb-zone-sub">{sublabel}</div>
        {!compact && (
          <button
            type="button"
            className="nb-btn nb-btn-dark"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Choose file
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <div className="nb-field-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

/* ============================ Upload Card ============================ */

interface UploadCardProps {
  badge: string;
  badgeVariant: "required" | "optional";
  title: string;
  step: string;
  description: string;
  status: string;
  ready: boolean;
  children: React.ReactNode;
}

const UploadCard: React.FC<UploadCardProps> = ({
  badge,
  badgeVariant,
  title,
  step,
  description,
  status,
  ready,
  children,
}) => (
  <section className={`upload-card nb-card nb-card-${badgeVariant}`}>
    <header className="nb-card-head">
      <div className="nb-card-title-row">
        <h2 className="nb-card-title">{title}</h2>
        <span className="nb-badge">{badge}</span>
      </div>
      <span className="nb-step">{step}</span>
    </header>
    <div className="nb-card-body">
      <p className="nb-card-desc">{description}</p>
      <div className="nb-card-content">{children}</div>
    </div>
    <footer className="nb-card-foot">
      <span className={`nb-dot${ready ? " is-ready" : ""}`} />
      <span className="nb-status">{status}</span>
    </footer>
  </section>
);

/* ============================ Uploaders ============================ */

const MAX_SIZE = 10 * 1024 * 1024;

const validateFile = (f: File): string | null => {
  const ok =
    /\.(pdf|docx)$/i.test(f.name) ||
    f.type === "application/pdf" ||
    f.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (!ok) return "Unsupported format. Please upload a PDF or DOCX file.";
  if (f.size > MAX_SIZE) return "File exceeds the 10 MB limit.";
  return null;
};

interface UploaderStateProps {
  file: UploadedFile | null;
  error: string | null;
  onFile: (f: UploadedFile | null) => void;
  onError: (e: string | null) => void;
}

const useFileValidation = ({ onFile, onError }: UploaderStateProps) =>
  useCallback(
    (raw: File) => {
      const err = validateFile(raw);
      if (err) {
        onError(err);
        return;
      }
      onError(null);
      onFile({ name: raw.name, size: raw.size, file: raw });
    },
    [onFile, onError],
  );

const ResumeUploader: React.FC<UploaderStateProps> = (props) => {
  const handle = useFileValidation(props);
  return (
    <DropZone
      label="Drop your resume here"
      sublabel="or click to browse. PDF or DOCX."
      accept=".pdf,.docx,application/pdf"
      file={props.file}
      error={props.error}
      onFile={handle}
      onRemove={() => {
        props.onFile(null);
        props.onError(null);
      }}
    />
  );
};

const JobDescriptionUploader: React.FC<
  UploaderStateProps & { text: string; onText: (t: string) => void }
> = ({ file, error, onFile, onError, text, onText }) => {
  const handle = useFileValidation({ file, error, onFile, onError });
  return (
    <div className="nb-jd">
      <div style={{ flex: "0 0 auto" }}>
        <DropZone
          label="Drop JD file here"
          sublabel="PDF or DOCX, or paste below"
          accept=".pdf,.docx,application/pdf"
          compact
          file={file}
          error={error}
          onFile={handle}
          onRemove={() => {
            onFile(null);
            onError(null);
          }}
        />
      </div>
      <div className="nb-or">
        <span className="nb-or-line" />
        <span className="nb-or-text">or paste text</span>
        <span className="nb-or-line" />
      </div>
      <textarea
        className="nb-textarea"
        value={text}
        onChange={(e) => onText(e.target.value)}
        placeholder="Paste the job description here..."
        aria-label="Job description text"
      />
    </div>
  );
};

/* ========================== Analysis Action ========================== */

interface AnalysisActionProps {
  enabled: boolean;
  hasJd: boolean;
  onRunAnalysis: () => Promise<void>;
  running: boolean;
}

const AnalysisAction: React.FC<AnalysisActionProps> = ({
  enabled,
  hasJd,
  onRunAnalysis,
  running,
}) => (
  <div className="analysis-action">
    <button
      type="button"
      className={`nb-btn nb-btn-primary${enabled && !running ? " is-ready" : ""}${running ? " is-running" : ""}`}
      onClick={onRunAnalysis}
      disabled={!enabled || running}
    >
      {running ? "Analyzing..." : "Run SkillLens analysis"}
      {!running && <ArrowIcon />}
    </button>
    <span className="nb-action-hint" key={enabled ? (hasJd ? "jd" : "solo") : "off"}>
      {enabled
        ? hasJd
          ? "Takes about 5 to 10 seconds"
          : "Resume-only analysis"
        : "Upload a resume to begin"}
    </span>
  </div>
);

/* =============================== App =============================== */

const API_BASE = "http://127.0.0.1:8000/api/v1";

const BROWSER_ID_KEY = "skilllens_browser_id";

function getBrowserId(): string {
  let id = localStorage.getItem(BROWSER_ID_KEY);

  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(BROWSER_ID_KEY, id);
  }

  return id;
}

interface UploadPageProps {
  onAnalysisComplete: (result: any, filename?: string) => void;
}

export default function UploadPage({ onAnalysisComplete }: UploadPageProps) {
  const [resumeFile, setResumeFile] = useState<UploadedFile | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jdFile, setJdFile] = useState<UploadedFile | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [jdText, setJdText] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasJd = jdFile !== null || jdText.trim().length > 0;

  // Mouse parallax for the floating backdrop shapes
  const shellRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = shellRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--mx", String((e.clientX / window.innerWidth - 0.5) * 2));
        el.style.setProperty("--my", String((e.clientY / window.innerHeight - 0.5) * 2));
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const runAnalysis = async () => {
    if (!resumeFile || running) return;

    setRunning(true);
    setError(null);

    try {
      const form = new FormData();

      form.append("resume", resumeFile.file);

      if (jdFile) {
        form.append("job_description", jdFile.file);
      } else if (jdText.trim()) {
        form.append("job_description_text", jdText.trim());
      }

      form.append("browser_id", getBrowserId());

      const endpoint = hasJd ? "/analyses/resume-jd" : "/analyses/resume";

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        body: form,
      });

      if (!response.ok) {
        let message = `Analysis failed (${response.status}).`;

        try {
          const body = await response.json();
          message =
            body?.message || body?.detail?.message || body?.detail || message;
        } catch {
          // Keep default error message
        }

        throw new Error(
          typeof message === "string"
            ? message
            : `Analysis failed (${response.status}).`,
        );
      }

      const body = await response.json();

      if (!body?.data) {
        throw new Error("Backend returned an empty analysis result.");
      }

      // Save analysis ID for future recovery
      if (body.data.analysis_id) {
        sessionStorage.setItem(
          "skilllens_last_analysis",
          JSON.stringify({ id: body.data.analysis_id }),
        );
      }

      // Navigate to dashboard through parent component
      onAnalysisComplete(body.data, resumeFile.name);
    } catch (err) {
      console.error("Analysis error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong during analysis.",
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="upload-page-shell" ref={shellRef}>
      <Backdrop />

      <main className="upload-page-main">
        <div className="upload-region-inner">
          <UploadCard
            badge="Required"
            badgeVariant="required"
            title="Resume"
            step="01"
            description="PDF or DOCX, up to 10 MB. Text is extracted locally before it leaves your browser."
            status={resumeFile ? `${resumeFile.name} selected` : "Waiting for file"}
            ready={resumeFile !== null}
          >
            <ResumeUploader
              file={resumeFile}
              error={resumeError}
              onFile={setResumeFile}
              onError={setResumeError}
            />
          </UploadCard>

          <UploadCard
            badge="Optional"
            badgeVariant="optional"
            title="Job description"
            step="02"
            description="Add a JD as a file or paste the text. Activates matching, gaps, and fit scoring."
            status={
              jdFile
                ? `${jdFile.name} selected`
                : hasJd
                  ? "Text added"
                  : "Optional, skip if not needed"
            }
            ready={hasJd}
          >
            <JobDescriptionUploader
              file={jdFile}
              error={jdError}
              onFile={setJdFile}
              onError={setJdError}
              text={jdText}
              onText={setJdText}
            />
          </UploadCard>
        </div>

        <div className="analysis-action-wrap">
          {error && (
            <div className="nb-error" role="alert">
              {error}
            </div>
          )}
          <AnalysisAction
            enabled={resumeFile !== null}
            hasJd={hasJd}
            running={running}
            onRunAnalysis={runAnalysis}
          />
        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&family=Archivo+Black&display=swap');

        .upload-page-shell {
          --ink: #000;
          --paper: #fff;
          --sun: #ffd93d;
          --blue: #6c8cff;
          --pink: #ff8fc2;
          --mint: #2fe08a;
          --red: #ff5a4d;
          --line: 3px solid var(--ink);
          --pad-x: 20px;
          --mx: 0;
          --my: 0;
          font-family: 'Archivo', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
          color: var(--ink);
          width: 100%;
          height: 100dvh;
          min-height: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          position: relative;
        }
        .upload-page-shell * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
        #root { width: 100%; height: 100%; overflow: hidden; }

        /* Flat sun-yellow field with a black dot grid */
        .nb-backdrop {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background-color: var(--sun);
          background-image: radial-gradient(#000 1.4px, transparent 1.6px);
          background-size: 22px 22px;
        }

        /* Floating shapes: drift on their own, lean toward the mouse */
        .nb-shape { position: absolute; display: block; translate: calc(var(--mx) * var(--k, 20px)) calc(var(--my) * var(--k, 20px)); transition: translate 0.4s ease-out; }
        .nb-shape i { display: block; width: 100%; height: 100%; border: var(--line); }
        .nb-shape-a { width: 70px; height: 70px; left: 3%; top: 16%; --k: -26px; }
        .nb-shape-a i { background: var(--pink); border-radius: 50%; animation: nb-float 6s ease-in-out infinite; }
        .nb-shape-b { width: 84px; height: 84px; right: 3%; top: 22%; --k: 34px; }
        .nb-shape-b i { background: var(--blue); box-shadow: 5px 5px 0 var(--ink); animation: nb-spin 16s linear infinite; }
        .nb-shape-c { width: 56px; height: 56px; right: 9%; bottom: 7%; --k: -18px; }
        .nb-shape-c i { background: var(--mint); border-radius: 50%; animation: nb-float 5s 1s ease-in-out infinite; }
        @keyframes nb-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-16px); } }
        @keyframes nb-spin { to { transform: rotate(360deg); } }

        .upload-page-main {
          position: relative;
          z-index: 1;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          padding: 100px 28px 0;
          max-width: 1240px;
          width: 100%;
          margin: 0 auto;
        }
        .upload-region-inner {
          flex: 1 1 0;
          min-height: 0;
          overflow: hidden;
          display: flex;
          gap: 28px;
          align-items: stretch;
          padding: 6px 18px 20px 6px;
        }

        /* ---------- Card ---------- */
        .upload-card {
          flex: 1 1 0;
          min-width: 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          background: var(--paper);
          border: var(--line);
          border-radius: 6px;
          box-shadow: 8px 8px 0 var(--ink);
          overflow: hidden;
          transition: transform 0.18s ease, box-shadow 0.18s ease;
          animation: nb-card-in 0.8s cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
        }
        .upload-card:nth-child(1) { animation-delay: 0.1s; }
        .upload-card:nth-child(2) { animation-delay: 0.26s; --tilt: -2deg; }
        .upload-card:hover { transform: translate(-3px, -3px); box-shadow: 12px 12px 0 var(--ink); }
        @keyframes nb-card-in {
          from { opacity: 0; transform: translateY(46px) rotate(var(--tilt, 2deg)) scale(0.96); }
          to { opacity: 1; transform: none; }
        }
        .nb-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px var(--pad-x);
          border-bottom: var(--line);
          flex-shrink: 0;
        }
        .nb-card-required .nb-card-head { background: var(--blue); }
        .nb-card-optional .nb-card-head { background: var(--pink); }
        .nb-card-title-row { display: flex; align-items: center; gap: 12px; min-width: 0; }
        .nb-card-title {
          margin: 0;
          font-family: 'Archivo Black', 'Archivo', Impact, sans-serif;
          font-weight: 400;
          font-size: 24px;
          line-height: 1.1;
          letter-spacing: -0.01em;
          white-space: nowrap;
        }
        .nb-badge {
          padding: 3px 10px;
          background: var(--paper);
          border: 2px solid var(--ink);
          border-radius: 999px;
          font-weight: 700;
          font-size: 12.5px;
          white-space: nowrap;
          transform: rotate(-3deg);
        }
        .nb-card-optional .nb-badge { transform: rotate(2deg); }
        .upload-card:hover .nb-badge { animation: nb-wiggle 0.6s ease; }
        @keyframes nb-wiggle { 25% { transform: rotate(5deg) scale(1.1); } 60% { transform: rotate(-6deg) scale(1.1); } }
        .nb-step {
          font-family: 'Archivo Black', 'Archivo', Impact, sans-serif;
          font-size: 17px;
          min-width: 42px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--ink);
          color: var(--sun);
          border-radius: 4px;
          flex-shrink: 0;
          transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1), background 0.15s ease;
        }
        .upload-card:hover .nb-step { transform: rotate(-8deg) scale(1.12); background: #222; }
        .nb-card-body {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          padding: 14px var(--pad-x) 0;
        }
        .nb-card-desc {
          margin: 0 0 12px;
          font-size: 14px;
          line-height: 1.45;
          font-weight: 600;
          flex-shrink: 0;
          max-width: 60ch;
        }
        .nb-card-content { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
        .nb-card-foot {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 14px;
          padding: 10px var(--pad-x);
          border-top: var(--line);
          background: #f1f1f1;
          flex-shrink: 0;
          min-width: 0;
        }
        .nb-dot {
          width: 14px;
          height: 14px;
          border: 2px solid var(--ink);
          background: var(--paper);
          flex-shrink: 0;
        }
        .nb-dot.is-ready { background: var(--mint); animation: nb-dot-pop 0.45s cubic-bezier(0.3, 1.8, 0.5, 1), nb-ring 1.8s 0.45s ease-out infinite; }
        @keyframes nb-dot-pop { from { transform: scale(0.2) rotate(45deg); } to { transform: none; } }
        @keyframes nb-ring { 0% { box-shadow: 0 0 0 0 rgba(47, 224, 138, 0.9); } 100% { box-shadow: 0 0 0 10px rgba(47, 224, 138, 0); } }
        .nb-status {
          font-size: 13.5px;
          font-weight: 600;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* ---------- Buttons ---------- */
        .nb-btn {
          font-family: inherit;
          font-weight: 700;
          color: var(--ink);
          background: var(--paper);
          border: var(--line);
          border-radius: 6px;
          box-shadow: 4px 4px 0 var(--ink);
          cursor: pointer;
          transition: transform 0.08s ease, box-shadow 0.08s ease;
        }
        .nb-btn:hover:not(:disabled) { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 var(--ink); }
        .nb-btn:active:not(:disabled) { transform: translate(4px, 4px); box-shadow: 0 0 0 var(--ink); }
        .nb-btn:disabled { cursor: not-allowed; box-shadow: none; background: #e4e4e4; color: #6b6b6b; border-style: dashed; }
        .nb-btn-dark {
  margin-top: 14px;
  padding: 9px 22px;
  font-size: 14px;
  background: var(--blue);
  color: var(--ink);
  box-shadow: 4px 4px 0 var(--ink);
}
        .nb-btn-dark:hover:not(:disabled) {
  background: var(--blue);
  color: var(--ink);
  box-shadow: 6px 6px 0 var(--ink);
}

        .nb-btn-icon { width: 34px; height: 34px; padding: 0; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 3px 3px 0 var(--ink); }
        .nb-btn-icon svg { transition: transform 0.2s ease; }
        .nb-btn-icon:hover:not(:disabled) { background: var(--red); }
        .nb-btn-icon:hover svg { transform: rotate(90deg); }
        .nb-btn-primary { display: inline-flex; align-items: center; gap: 10px; padding: 12px 30px; font-size: 16px; background: var(--blue); white-space: nowrap; }
        .nb-btn-primary svg { transition: transform 0.15s ease; }
        .nb-btn-primary:hover:not(:disabled) svg { transform: translateX(4px); }
        .nb-btn-primary.is-ready { animation: nb-nudge 2.6s 0.8s ease-in-out infinite; }
        .nb-btn-primary.is-ready:hover { animation: none; }
        @keyframes nb-nudge { 0%, 70%, 100% { transform: none; } 78% { transform: translateY(-5px) rotate(-1.5deg); } 86% { transform: translateY(0) rotate(1.2deg); } 93% { transform: translateY(-2px); } }
        .nb-btn-primary.is-running:disabled {
          background: repeating-linear-gradient(135deg, var(--sun) 0 14px, var(--paper) 14px 28px);
          background-size: 40px 40px;
          color: var(--ink);
          border-style: solid;
          box-shadow: 4px 4px 0 var(--ink);
          animation: nb-stripes 0.8s linear infinite;
        }
        @keyframes nb-stripes { to { background-position: 40px 0; } }

        .upload-page-shell :focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 6px var(--paper); }

        /* ---------- Drop zone ---------- */
        .nb-zone-wrap { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
        .nb-zone {
          flex: 1 1 auto;
          min-height: 120px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          padding: 18px 20px;
          border: 3px dashed var(--ink);
          border-radius: 6px;
          background: var(--paper);
          cursor: pointer;
          transition: background 0.12s ease, transform 0.12s ease;
        }
        .nb-zone.is-compact { padding: 14px 16px; }
        .nb-zone:hover { background: #fff7cf; }
        .nb-zone.is-over { background: var(--mint); transform: rotate(-0.6deg) scale(1.01); border-style: solid; }
        .nb-zone:hover .nb-zone-icon { transform: rotate(-8deg) scale(1.08); background: var(--pink); }
        .nb-zone-icon svg { animation: nb-bob 2.2s ease-in-out infinite; }
        .nb-zone:hover .nb-zone-icon svg { animation-duration: 0.9s; }
        @keyframes nb-bob { 0%, 100% { transform: translateY(2px); } 50% { transform: translateY(-3px); } }
        .nb-zone-icon {
          transition: transform 0.2s cubic-bezier(0.3, 1.6, 0.5, 1), background 0.15s ease;
          width: 46px;
          height: 46px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 10px;
          background: var(--sun);
          border: var(--line);
          border-radius: 4px;
          box-shadow: 3px 3px 0 var(--ink);
          flex-shrink: 0;
        }
        .nb-zone.is-compact .nb-zone-icon { width: 36px; height: 36px; margin-bottom: 8px; }
        .nb-zone-label { font-family: 'Archivo Black', 'Archivo', Impact, sans-serif; font-size: 17px; }
        .nb-zone.is-compact .nb-zone-label { font-size: 15px; }
        .nb-zone-sub { font-size: 13.5px; font-weight: 600; margin-top: 3px; }
        .nb-field-error {
          flex-shrink: 0;
          margin-top: 10px;
          padding: 6px 10px;
          background: var(--red);
          border: 2px solid var(--ink);
          font-size: 13px;
          font-weight: 700;
          animation: nb-shake 0.45s ease;
        }
        @keyframes nb-shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }

        /* ---------- Selected file ---------- */
        .nb-file {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          background: var(--mint);
          border: var(--line);
          border-radius: 6px;
          box-shadow: 4px 4px 0 var(--ink);
          animation: nb-pop 0.5s cubic-bezier(0.3, 1.6, 0.5, 1);
          transition: transform 0.12s ease, box-shadow 0.12s ease;
        }
        .nb-file:hover { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 var(--ink); }
        @keyframes nb-pop { from { opacity: 0; transform: scale(0.8) rotate(-3deg); } to { opacity: 1; transform: none; } }
        .nb-file-icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--paper);
          border: 2px solid var(--ink);
          border-radius: 4px;
          flex-shrink: 0;
        }
        .nb-file-meta { flex: 1; min-width: 0; text-align: left; }
        .nb-file-name { font-weight: 700; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .nb-file-size { font-size: 12.5px; font-weight: 600; margin-top: 2px; }

        /* ---------- JD column ---------- */
        .nb-jd { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
        .nb-or { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
        .nb-or-line { flex: 1; height: 3px; background: var(--ink); }
        .nb-or-text { font-weight: 700; font-size: 13px; }
.nb-textarea {
  width: 100%;
  flex: 1 1 auto;
  min-height: 80px;
  resize: none;
  padding: 12px 14px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  color: var(--ink);
  background: var(--paper);
  border: var(--line);
  border-radius: 6px;
  outline: none;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.nb-textarea:hover:not(:focus) { background: #fff7cf; }
.nb-textarea::placeholder { color: #6b6b6b; }
.nb-textarea:focus {
  background: #dbe3ff;          /* very light blue */
  border-color: var(--ink);     /* keep single border, no double ring */
  box-shadow: none;             /* removes the double-border shadow */
  outline: none;                /* removes the browser focus ring */
  transform: none;
}

        /* ---------- Action bar ---------- */
        .analysis-action-wrap { position: relative; z-index: 10; flex: 0 0 auto; padding: 10px 0 22px; }
        .analysis-action {
          margin: 0 auto;
          width: 100%;
          max-width: 680px;
          padding: 12px 16px;
          background: var(--paper);
          border: var(--line);
          border-radius: 6px;
          box-shadow: 6px 6px 0 var(--ink);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          animation: nb-bar-in 0.7s 0.5s cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .analysis-action:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--ink); }
        @keyframes nb-bar-in { from { opacity: 0; transform: translateY(40px) scale(0.96); } to { opacity: 1; transform: none; } }
        .nb-action-hint { font-size: 13.5px; font-weight: 600; text-align: center; animation: nb-hint 0.35s ease; }
        @keyframes nb-hint { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .nb-error {
          max-width: 680px;
          margin: 0 auto 12px;
          padding: 8px 14px;
          background: var(--red);
          border: var(--line);
          box-shadow: 4px 4px 0 var(--ink);
          font-weight: 700;
          font-size: 14px;
          animation: nb-shake 0.45s ease;
        }

        @media (max-height: 720px) and (min-width: 901px) {
          .upload-page-main { padding-top: 84px; }
          .upload-region-inner { padding-bottom: 8px; gap: 22px; }
          .upload-page-shell { --pad-x: 16px; }
          .nb-card-head { padding-top: 8px; padding-bottom: 8px; }
          .analysis-action-wrap { padding: 6px 0 14px; }
          .analysis-action { padding: 8px 12px; }
        }

        /* Mobile/tablet scroll naturally; desktop remains one-screen. */
        @media (max-width: 900px) {
          html, body, #root { height: auto; min-height: 100%; overflow-x: hidden; overflow-y: auto; }
          .upload-page-shell { height: auto; min-height: 100dvh; overflow: visible; }
          .upload-page-main { min-height: 100dvh; height: auto; overflow: visible; flex: 1 0 auto; padding: 20px 18px 0; }
          .upload-region-inner { flex: 0 0 auto; min-height: auto; overflow: visible; flex-direction: column; gap: 26px; padding-right: 8px; }
          .upload-card { flex: 0 0 auto; min-height: 320px; }
          .analysis-action-wrap { padding: 18px 8px 26px 0; }
          .analysis-action { max-width: 100%; flex-wrap: wrap; }
        }

        @media (max-width: 600px) {
          .nb-shape { display: none; }
          .analysis-action { flex-direction: column; gap: 10px; padding: 14px; }
          .analysis-action button { width: 100%; }
          .nb-card-title { font-size: 20px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .upload-page-shell *, .upload-page-shell *::before { transition: none !important; animation: none !important; }
          .nb-shape { translate: none; }
          .nb-zone.is-over { transform: none; }
        }
      `}</style>
    </div>
  );
}
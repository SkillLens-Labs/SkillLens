from __future__ import annotations

import json
import sqlite3
import threading
from pathlib import Path

from backend.app.domain.analysis import AnalysisResult

_SCHEMA = """
CREATE TABLE IF NOT EXISTS analyses (
    analysis_id TEXT PRIMARY KEY,
    payload     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
)
"""


class AnalysisStore:
    """
    SQLite-backed persistence for completed analyses.

    Every analysis belongs to the browser identifier that created it.
    Get/pop enforce ownership whenever a browser_id is supplied, so one
    visitor cannot read or delete another visitor's analysis. Supplying
    no browser_id keeps the previous backward-compatible behavior.
    Pass db_path=None for a pure in-memory fallback.

    Analyses older than RETENTION_DAYS are pruned when the store first
    opens in a process, so nothing is kept indefinitely.
    """

    RETENTION_DAYS = 7

    def __init__(self, db_path: str | None = "skilllens.db") -> None:
        self._memory: dict[str, tuple[AnalysisResult, str | None]] = {}
        self._db_path = db_path
        self._conn: sqlite3.Connection | None = None
        self._lock = threading.Lock()

    def _ensure_connection(self) -> sqlite3.Connection | None:
        if self._db_path is None:
            return None
        if self._conn is None:
            path = Path(self._db_path)
            path.parent.mkdir(parents=True, exist_ok=True)
            self._conn = sqlite3.connect(str(path), check_same_thread=False)
            self._conn.execute(_SCHEMA)
            for column in ("browser_id", "summary"):
                try:
                    self._conn.execute(
                        f"ALTER TABLE analyses ADD COLUMN {column} TEXT"
                    )
                    self._conn.commit()
                except sqlite3.OperationalError:
                    pass  # column already exists
            self._conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_analyses_browser_id "
                "ON analyses (browser_id)"
            )
            self._conn.execute(
                "DELETE FROM analyses "
                "WHERE created_at < datetime('now', ?)",
                (f"-{self.RETENTION_DAYS} days",),
            )
            self._conn.commit()
        return self._conn

    @staticmethod
    def _owns(row_browser_id: str | None, browser_id: str | None) -> bool:
        if row_browser_id is None or browser_id is None:
            return True  # legacy rows and unauthenticated calls stay compatible
        return row_browser_id == browser_id

    def __setitem__(self, analysis_id: str, result: AnalysisResult) -> None:
        self.set(analysis_id, result, browser_id=None)

    def set(
        self,
        analysis_id: str,
        result: AnalysisResult,
        *,
        browser_id: str | None = None,
    ) -> None:
        with self._lock:
            self._memory[analysis_id] = (result, browser_id)
            conn = self._ensure_connection()
            if conn is None:
                return
            conn.execute(
                "INSERT OR REPLACE INTO analyses "
                "(analysis_id, payload, summary, browser_id) VALUES (?, ?, ?, ?)",
                (
                    analysis_id,
                    result.model_dump_json(),
                    self._summarize(result),
                    browser_id,
                ),
            )
            conn.commit()

    def get(
        self,
        analysis_id: str,
        *,
        browser_id: str | None = None,
    ) -> AnalysisResult | None:
        with self._lock:
            cached = self._memory.get(analysis_id)
            if cached is not None:
                result, owner = cached
                if not self._owns(owner, browser_id):
                    return None
                return result
            conn = self._ensure_connection()
            if conn is None:
                return None
            row = conn.execute(
                "SELECT payload, browser_id FROM analyses WHERE analysis_id = ?",
                (analysis_id,),
            ).fetchone()
        if row is None or not self._owns(row[1], browser_id):
            return None
        result = AnalysisResult.model_validate_json(row[0])
        with self._lock:
            self._memory[analysis_id] = (result, row[1])
        return result

    def list_for(
        self,
        browser_id: str,
        limit: int = 50,
    ) -> list[dict[str, object]]:
        """History summaries for one browser, newest first."""
        items: list[dict[str, object]] = []
        with self._lock:
            conn = self._ensure_connection()
            if conn is None:
                # Memory-only store: build history from cached entries.
                seen: set[str] = set()
                for analysis_id, (result, owner) in self._memory.items():
                    if owner != browser_id or analysis_id in seen:
                        continue
                    seen.add(analysis_id)
                    item: dict[str, object] = {
                        "analysis_id": analysis_id,
                        "created_at": "",
                    }
                    item.update(json.loads(self._summarize(result)))
                    items.append(item)
                return items
            rows = conn.execute(
                "SELECT analysis_id, summary, created_at FROM analyses "
                "WHERE browser_id = ? ORDER BY created_at DESC, rowid DESC "
                "LIMIT ?",
                (browser_id, limit),
            ).fetchall()
        for analysis_id, summary, created_at in rows:
            item = {"analysis_id": analysis_id, "created_at": created_at}
            if summary:
                item.update(json.loads(summary))
            items.append(item)
        return items

    def pop(
        self,
        analysis_id: str,
        *,
        browser_id: str | None = None,
        default: object = None,
    ) -> object:
        with self._lock:
            cached = self._memory.get(analysis_id)
            conn = self._ensure_connection()
            result: AnalysisResult | None = None
            if conn is None:
                if cached is not None and self._owns(cached[1], browser_id):
                    result = cached[0]
                    del self._memory[analysis_id]
            else:
                row = conn.execute(
                    "SELECT payload, browser_id FROM analyses WHERE analysis_id = ?",
                    (analysis_id,),
                ).fetchone()
                owner = row[1] if row is not None else (
                    cached[1] if cached is not None else None
                )
                if row is not None and self._owns(owner, browser_id):
                    result = AnalysisResult.model_validate_json(row[0])
                    conn.execute(
                        "DELETE FROM analyses WHERE analysis_id = ?",
                        (analysis_id,),
                    )
                    conn.commit()
                    self._memory.pop(analysis_id, None)
                elif row is None and cached is not None and self._owns(
                    cached[1], browser_id
                ):
                    result = cached[0]
                    del self._memory[analysis_id]
        return result if result is not None else default

    def delete_for_browser(self, browser_id: str) -> int:
        """Delete every analysis owned by one browser. Returns the count."""
        with self._lock:
            stale = [
                analysis_id
                for analysis_id, entry in self._memory.items()
                if entry[1] == browser_id
            ]
            for analysis_id in stale:
                del self._memory[analysis_id]
            conn = self._ensure_connection()
            if conn is None:
                return len(stale)
            cursor = conn.execute(
                "DELETE FROM analyses WHERE browser_id = ?",
                (browser_id,),
            )
            conn.commit()
            return cursor.rowcount

    @staticmethod
    def _summarize(result: AnalysisResult) -> str:
        mode = getattr(result, "analysis_mode", None)
        scoring = getattr(result, "scoring", None)
        quality = getattr(result, "resume_quality", None)
        overall: float | None = None
        if scoring is not None and getattr(scoring, "overall_score", None) is not None:
            overall = float(scoring.overall_score)
        elif quality is not None and getattr(quality, "overall_score", None) is not None:
            overall = float(quality.overall_score)
        job = getattr(result, "job_profile", None)
        return json.dumps(
            {
                "mode": getattr(mode, "value", str(mode)) if mode is not None else None,
                "overall": overall,
                "job_title": getattr(job, "job_title", None) if job is not None else None,
            }
        )

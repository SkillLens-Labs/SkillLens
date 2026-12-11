from __future__ import annotations

import io
from pathlib import Path

from docx import Document

from backend.app.domain.analysis import AnalysisResult
from backend.app.infrastructure.analysis_store import AnalysisStore
from backend.app.orchestration.concrete_analysis_orchestrator import (
    ConcreteAnalysisOrchestrator,
)
from backend.app.schemas.requests import ResumeAnalysisRequest, ResumeDocumentInput


def _docx_input() -> ResumeDocumentInput:
    document = Document()
    document.add_paragraph("Raghuvir Anturkar")
    document.add_paragraph("Email: test@example.com")
    document.add_paragraph("PROFESSIONAL SUMMARY")
    document.add_paragraph("Data analyst experienced with Python and SQL.")
    document.add_paragraph("TECHNICAL SKILLS")
    document.add_paragraph("Python, SQL, Docker, React, Pandas")
    document.add_paragraph("EXPERIENCE")
    document.add_paragraph(
        "Data Analyst at Acme. Built analytics pipelines with Python "
        "and SQL, reducing reporting time by 40%."
    )
    document.add_paragraph("EDUCATION")
    document.add_paragraph("B.E. Computer Science, SGBAU, 2027")

    buffer = io.BytesIO()
    document.save(buffer)
    return ResumeDocumentInput(
        filename="resume.docx",
        content=buffer.getvalue(),
        content_type=(
            "application/vnd.openxmlformats-officedocument"
            ".wordprocessingml.document"
        ),
    )


def _run_analysis(
    tmp_path: Path,
    browser_id: str | None = None,
) -> tuple[AnalysisStore, AnalysisResult]:
    store = AnalysisStore(db_path=str(tmp_path / "skilllens.db"))
    orchestrator = ConcreteAnalysisOrchestrator(analysis_store=store)
    request = ResumeAnalysisRequest(browser_id=browser_id)
    result = orchestrator.analyze_resume(_docx_input(), request)
    return store, result


def test_analysis_survives_repository_restart(tmp_path: Path) -> None:
    db_path = str(tmp_path / "skilllens.db")

    store = AnalysisStore(db_path=db_path)
    orchestrator = ConcreteAnalysisOrchestrator(analysis_store=store)
    request = ResumeAnalysisRequest(browser_id="browser-a")
    result = orchestrator.analyze_resume(_docx_input(), request)

    # Fresh store on the same database file: simulates a backend restart.
    second = AnalysisStore(db_path=db_path)
    loaded = second.get(result.analysis_id, browser_id="browser-a")
    assert loaded is not None
    assert loaded.analysis_id == result.analysis_id


def test_other_browser_cannot_read_analysis(tmp_path: Path) -> None:
    store, result = _run_analysis(tmp_path, browser_id="browser-a")

    # Wrong browser ID: not found. Modified IDs give nothing away.
    assert store.get(result.analysis_id, browser_id="browser-b") is None
    # Correct browser: readable.
    assert store.get(result.analysis_id, browser_id="browser-a") is not None


def test_other_browser_cannot_delete_analysis(tmp_path: Path) -> None:
    store, result = _run_analysis(tmp_path, browser_id="browser-a")

    assert store.pop(result.analysis_id, browser_id="browser-b", default=None) is None
    assert store.get(result.analysis_id, browser_id="browser-a") is not None

    assert store.pop(result.analysis_id, browser_id="browser-a", default=None) is not None
    assert store.get(result.analysis_id, browser_id="browser-a") is None


def test_history_lists_only_own_browser(tmp_path: Path) -> None:
    db_path = str(tmp_path / "skilllens.db")
    store = AnalysisStore(db_path=db_path)
    orchestrator = ConcreteAnalysisOrchestrator(analysis_store=store)

    first = orchestrator.analyze_resume(
        _docx_input(), ResumeAnalysisRequest(browser_id="browser-a")
    )
    second = orchestrator.analyze_resume(
        _docx_input(), ResumeAnalysisRequest(browser_id="browser-b")
    )

    history_a = store.list_for("browser-a")
    history_b = store.list_for("browser-b")

    assert [item["analysis_id"] for item in history_a] == [first.analysis_id]
    assert [item["analysis_id"] for item in history_b] == [second.analysis_id]


def test_memory_only_fallback() -> None:
    store = AnalysisStore(db_path=None)
    result = AnalysisResult.model_construct(analysis_id="a-4")

    store.set("a-4", result, browser_id="browser-a")
    assert store.get("a-4", browser_id="browser-a") is result
    assert store.get("a-4", browser_id="browser-b") is None
    assert store.list_for("browser-a") != []
    assert store.list_for("browser-b") == []
    assert store.pop("a-4", browser_id="browser-a", default=None) is result
    assert store.get("a-4", browser_id="browser-a") is None


def test_orchestrator_uses_injected_store() -> None:
    store = AnalysisStore(db_path=None)
    result = AnalysisResult.model_construct(analysis_id="a-5")
    store.set("a-5", result, browser_id="browser-a")

    orchestrator = ConcreteAnalysisOrchestrator(analysis_store=store)
    assert orchestrator.get_analysis("a-5", "browser-a") is result
    assert orchestrator.get_analysis("a-5", "browser-b") is None

    assert orchestrator.delete_analysis("a-5", "browser-b") is False
    assert orchestrator.delete_analysis("a-5", "browser-a") is True
    assert orchestrator.get_analysis("a-5", "browser-a") is None


def test_delete_for_browser_clears_only_that_browser() -> None:
    store = AnalysisStore(db_path=None)
    store.set(
        "b-1",
        AnalysisResult.model_construct(analysis_id="b-1"),
        browser_id="browser-a",
    )
    store.set(
        "b-2",
        AnalysisResult.model_construct(analysis_id="b-2"),
        browser_id="browser-b",
    )

    deleted = store.delete_for_browser("browser-a")

    assert deleted == 1
    assert store.get("b-1", browser_id="browser-a") is None
    assert store.get("b-2", browser_id="browser-b") is not None


def test_old_analyses_are_pruned_on_store_open(tmp_path) -> None:
    import sqlite3

    db_path = str(tmp_path / "skilllens.db")
    store = AnalysisStore(db_path=db_path)
    store.set(
        "old-1",
        AnalysisResult.model_construct(analysis_id="old-1"),
        browser_id="browser-a",
    )
    store.set(
        "new-1",
        AnalysisResult.model_construct(analysis_id="new-1"),
        browser_id="browser-a",
    )

    conn = sqlite3.connect(db_path)
    conn.execute(
        "UPDATE analyses SET created_at = datetime('now', '-30 days') "
        "WHERE analysis_id = 'old-1'"
    )
    conn.commit()
    conn.close()

    # A fresh store on the same file prunes old rows at open.
    # Pruning is lazy: it runs on the first DB access in the process.
    second = AnalysisStore(db_path=db_path)
    assert second.get("old-1", browser_id="browser-a") is None

    import sqlite3

    conn = sqlite3.connect(db_path)
    remaining = [
        row[0]
        for row in conn.execute("SELECT analysis_id FROM analyses").fetchall()
    ]
    conn.close()
    assert remaining == ["new-1"]

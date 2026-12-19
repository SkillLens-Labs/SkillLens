from __future__ import annotations

import random

import pytest

from backend.app.analysis.embedding_attribution import EmbeddingAttributionAnalyzer


class FakeEncoder:
    """Deterministic stand-in: each string maps to a stable unit vector."""

    def __init__(self, dim: int = 16) -> None:
        self.dim = dim

    def _vector(self, text: str) -> list[float]:
        rng = random.Random(text)
        vector = [rng.uniform(-1.0, 1.0) for _ in range(self.dim)]
        norm = sum(v * v for v in vector) ** 0.5
        return [v / norm for v in vector]

    def encode(self, texts, normalize_embeddings=True):
        return [self._vector(text) for text in texts]


def _analyzer() -> EmbeddingAttributionAnalyzer:
    return EmbeddingAttributionAnalyzer(encoder=FakeEncoder())


def test_contributions_sum_exactly_to_similarity() -> None:
    analyzer = _analyzer()
    attribution = analyzer.attribute(
        resume_skill_id="r1",
        job_skill_id="j1",
        resume_name="data analysis python",
        job_name="analytics with data",
        similarity=0.72,
    )

    assert attribution is not None
    total = sum(pair.contribution for pair in attribution.pairs)
    assert total == pytest.approx(0.72, abs=1e-9)
    # Shares sum to 1.0 across resume words (signed).
    assert sum(attribution.resume_word_shares.values()) == pytest.approx(1.0, abs=1e-9)


def test_identical_single_word_takes_full_share() -> None:
    analyzer = _analyzer()
    attribution = analyzer.attribute(
        resume_skill_id="r1",
        job_skill_id="j1",
        resume_name="python",
        job_name="python",
        similarity=1.0,
    )

    assert attribution is not None
    assert len(attribution.pairs) == 1
    assert attribution.pairs[0].share == pytest.approx(1.0, abs=1e-9)
    assert attribution.pairs[0].resume_word == "python"


def test_summary_lines_ranked_by_share() -> None:
    analyzer = _analyzer()
    attribution = analyzer.attribute(
        resume_skill_id="r1",
        job_skill_id="j1",
        resume_name="machine learning",
        job_name="deep learning",
        similarity=0.8,
    )

    assert attribution is not None
    lines = attribution.summary_lines()
    assert lines
    assert "%" in lines[0]


def test_deterministic_for_same_inputs() -> None:
    analyzer = _analyzer()
    first = analyzer.attribute(
        resume_skill_id="r1",
        job_skill_id="j1",
        resume_name="cloud computing",
        job_name="aws cloud",
        similarity=0.6,
    )
    second = analyzer.attribute(
        resume_skill_id="r1",
        job_skill_id="j1",
        resume_name="cloud computing",
        job_name="aws cloud",
        similarity=0.6,
    )

    assert first is not None and second is not None
    assert first.summary_lines() == second.summary_lines()


def test_rank_evidence_orders_by_similarity() -> None:
    analyzer = _analyzer()
    ranked = analyzer.rank_evidence(
        evidence_texts=["built pipelines", "led a team", "wrote reports"],
        target_name="built pipelines",
        limit=2,
    )

    assert len(ranked) == 2
    assert ranked[0][0] == "built pipelines"
    assert ranked[0][1] == pytest.approx(1.0, abs=1e-9)


def test_empty_names_return_none() -> None:
    assert _analyzer().attribute(
        resume_skill_id="r",
        job_skill_id="j",
        resume_name="",
        job_name="x",
    ) is None


def test_encoder_warm_guard_recovers_after_load() -> None:
    """Regression: a missing SkillMatcher import made the guard silently
    return False, zeroing all live attributions. The warm path must work."""
    from backend.app.analysis.skill_matcher import SkillMatcher

    SkillMatcher._get_encoder("all-MiniLM-L6-v2")  # loads real encoder
    assert EmbeddingAttributionAnalyzer.encoder_is_warm() is True

    live = EmbeddingAttributionAnalyzer().attribute(
        resume_skill_id="r",
        job_skill_id="j",
        resume_name="pytorch models",
        job_name="deep learning",
        similarity=0.7,
    )
    assert live is not None
    assert live.pairs

from __future__ import annotations

from types import SimpleNamespace

import pytest

from backend.app.analysis.shapley import ShapleyAttributionAnalyzer
from backend.app.analysis.counterfactual import CounterfactualAnalyzer
from backend.app.domain.scoring import DimensionScore
from backend.app.domain.matching import (
    JobRequirement,
    JobRequirementCategory,
    JobRequirementType,
    MatchingResult,
    RequirementAlignment,
    RequirementMatchStatus,
)


def _requirement(req_id: str, category=JobRequirementCategory.SKILL) -> JobRequirement:
    return JobRequirement(
        requirement_id=req_id,
        text=f"Requirement {req_id}",
        requirement_type=JobRequirementType.REQUIRED,
        category=category,
        skill_id=None,
        canonical_name=None,
        evidence=[],
        confidence=None,
        metadata={},
    )


def _matching(statuses: dict[str, RequirementMatchStatus]) -> MatchingResult:
    return MatchingResult(
        skill_matches=[],
        requirement_alignments=[
            RequirementAlignment(requirement_id=r, status=s, evidence=[],
                                 confidence=None, rationale=None)
            for r, s in statuses.items()
        ],
        confidence=None,
        evidence=[],
        metadata={},
    )


def _scoring() -> SimpleNamespace:
    """required_skills actual = 60 (full coalition mean 50 -> factor 1.2),
    domain = 70 with no players. Overall = (60*.5 + 70*.1)/.6 = 61.667."""
    return SimpleNamespace(dimension_scores=[
        DimensionScore(dimension="required_skills", score=60.0, weight=0.5),
        DimensionScore(dimension="domain", score=70.0, weight=0.1),
    ])


EXPECTED = (60.0 * 0.5 + 70.0 * 0.1) / 0.6


def test_shapley_reproduces_the_displayed_score() -> None:
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=[_requirement("a"), _requirement("b")],
        matching=_matching({
            "a": RequirementMatchStatus.MATCHED,
            "b": RequirementMatchStatus.UNMATCHED,
        }),
        overall_score=0.0,
        scoring=_scoring(),
    )

    assert result is not None
    assert result.overall_score == pytest.approx(EXPECTED, abs=0.01)
    assert result.efficiency_error < 1e-6


def test_counterfactual_baseline_matches_the_displayed_score() -> None:
    result = CounterfactualAnalyzer().analyze(
        requirements=[_requirement("a"), _requirement("b")],
        matching=_matching({
            "a": RequirementMatchStatus.MATCHED,
            "b": RequirementMatchStatus.PARTIAL,
        }),
        scoring=_scoring(),
    )

    assert result is not None
    assert result.baseline_score == pytest.approx(61.6667, abs=0.01)
    add = next(s for s in result.scenarios if s.scenario == "add")
    assert add.counterfactual_score == pytest.approx(78.3333, abs=0.01)
    assert add.score_delta == pytest.approx(78.3333 - 61.6667, abs=0.02)


def test_certifications_are_not_players() -> None:
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=[_requirement("c", JobRequirementCategory.CERTIFICATION)],
        matching=_matching({"c": RequirementMatchStatus.MATCHED}),
        overall_score=0.0,
    )
    assert result is None  # no scored players -> no game

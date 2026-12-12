from __future__ import annotations

import pytest

from backend.app.analysis.shapley import ShapleyAttributionAnalyzer
from backend.app.domain.matching import (
    JobRequirement,
    JobRequirementCategory,
    JobRequirementType,
    MatchingResult,
    RequirementAlignment,
    RequirementMatchStatus,
)


def _requirement(req_id: str, category=JobRequirementCategory.SKILL,
                 req_type=JobRequirementType.REQUIRED) -> JobRequirement:
    return JobRequirement(
        requirement_id=req_id,
        text=f"Requirement {req_id}",
        requirement_type=req_type,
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
            RequirementAlignment(
                requirement_id=req_id,
                status=status,
                evidence=[],
                confidence=None,
                rationale=None,
            )
            for req_id, status in statuses.items()
        ],
        confidence=None,
        evidence=[],
        metadata={},
    )


def test_efficiency_axiom_exact() -> None:
    """Attributions sum exactly to overall minus baseline."""
    requirements = [_requirement(f"r{i}") for i in range(6)]
    statuses = {
        f"r{i}": RequirementMatchStatus.MATCHED if i % 2 == 0
        else RequirementMatchStatus.PARTIAL
        for i in range(6)
    }
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=requirements,
        matching=_matching(statuses),
        overall_score=0.0,  # recomputed internally; not used
    )

    assert result is not None
    assert result.method == "exact"
    total = sum(a.shapley_points for a in result.attributions)
    assert result.efficiency_error < 1e-6
    assert abs(total - (result.overall_score - result.baseline_score)) < 1e-6


def test_symmetry_axiom() -> None:
    """Identical players receive identical attributions."""
    requirements = [
        _requirement("a"),
        _requirement("b"),
        _requirement("c", JobRequirementCategory.EXPERIENCE),
    ]
    statuses = {
        "a": RequirementMatchStatus.MATCHED,
        "b": RequirementMatchStatus.MATCHED,
        "c": RequirementMatchStatus.PARTIAL,
    }
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=requirements,
        matching=_matching(statuses),
        overall_score=0.0,
    )

    assert result is not None
    by_id = {a.requirement_id: a for a in result.attributions}
    assert by_id["a"].shapley_points == pytest.approx(by_id["b"].shapley_points)


def test_null_player_gets_zero() -> None:
    """An unmatched requirement never changes the score: Shapley value 0."""
    requirements = [_requirement("matched"), _requirement("unmatched")]
    statuses = {
        "matched": RequirementMatchStatus.MATCHED,
        "unmatched": RequirementMatchStatus.UNMATCHED,
    }
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=requirements,
        matching=_matching(statuses),
        overall_score=0.0,
    )

    assert result is not None
    by_id = {a.requirement_id: a for a in result.attributions}
    assert by_id["unmatched"].shapley_points == pytest.approx(0.0, abs=1e-9)
    assert by_id["matched"].shapley_points > 0


def test_sampled_path_for_large_games_is_deterministic() -> None:
    """Games above the exact limit use seeded sampling: reproducible."""
    requirements = [_requirement(f"r{i}") for i in range(20)]
    statuses = {
        f"r{i}": (
            RequirementMatchStatus.MATCHED if i % 3 == 0
            else RequirementMatchStatus.PARTIAL if i % 3 == 1
            else RequirementMatchStatus.UNMATCHED
        )
        for i in range(20)
    }
    analyzer = ShapleyAttributionAnalyzer()
    first = analyzer.attribute(
        requirements=requirements, matching=_matching(statuses), overall_score=0.0
    )
    second = analyzer.attribute(
        requirements=requirements, matching=_matching(statuses), overall_score=0.0
    )

    assert first is not None and second is not None
    assert first.method == "sampled"
    assert first.permutations == analyzer._SAMPLED_PERMUTATIONS
    assert [a.shapley_points for a in first.attributions] == [
        a.shapley_points for a in second.attributions
    ]
    # Sampled estimates stay within tolerance of the efficiency axiom.
    assert first.efficiency_error < 2.0


def test_summary_lines_ranked_by_impact() -> None:
    requirements = [_requirement("sql"), _requirement("docker")]
    statuses = {
        "sql": RequirementMatchStatus.MATCHED,
        "docker": RequirementMatchStatus.UNMATCHED,
    }
    result = ShapleyAttributionAnalyzer().attribute(
        requirements=requirements, matching=_matching(statuses), overall_score=0.0
    )

    assert result is not None
    lines = result.summary_lines()
    assert lines
    assert "sql" in lines[0]

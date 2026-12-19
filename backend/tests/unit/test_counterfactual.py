from __future__ import annotations

import pytest

from backend.app.analysis.counterfactual import CounterfactualAnalyzer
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


def test_add_scenario_projects_higher_score() -> None:
    requirements = [_requirement("sql"), _requirement("docker")]
    statuses = {
        "sql": RequirementMatchStatus.MATCHED,
        "docker": RequirementMatchStatus.UNMATCHED,
    }
    result = CounterfactualAnalyzer().analyze(
        requirements=requirements, matching=_matching(statuses)
    )

    assert result is not None
    add = next(s for s in result.scenarios if s.requirement_id == "docker" and s.scenario == "add")
    assert add.score_delta > 0
    assert add.counterfactual_score == pytest.approx(add.current_score + add.score_delta, abs=1e-6)


def test_remove_scenario_projects_lower_score() -> None:
    requirements = [_requirement("sql"), _requirement("docker")]
    statuses = {
        "sql": RequirementMatchStatus.MATCHED,
        "docker": RequirementMatchStatus.PARTIAL,
    }
    result = CounterfactualAnalyzer().analyze(
        requirements=requirements, matching=_matching(statuses)
    )

    assert result is not None
    remove = next(s for s in result.scenarios if s.scenario == "remove")
    assert remove.score_delta < 0


def test_no_scenario_for_extreme_statuses() -> None:
    """Fully matched requirements get no 'add'; unmatched get no 'remove'."""
    requirements = [_requirement("sql"), _requirement("docker")]
    statuses = {
        "sql": RequirementMatchStatus.MATCHED,
        "docker": RequirementMatchStatus.UNMATCHED,
    }
    result = CounterfactualAnalyzer().analyze(
        requirements=requirements, matching=_matching(statuses)
    )

    assert result is not None
    assert all(
        not (s.requirement_id == "sql" and s.scenario == "add")
        for s in result.scenarios
    )
    assert all(
        not (s.requirement_id == "docker" and s.scenario == "remove")
        for s in result.scenarios
    )


def test_partial_requirement_has_both_scenarios() -> None:
    requirements = [_requirement("sql")]
    result = CounterfactualAnalyzer().analyze(
        requirements=requirements,
        matching=_matching({"sql": RequirementMatchStatus.PARTIAL}),
    )

    assert result is not None
    assert {s.scenario for s in result.scenarios} == {"add", "remove"}


def test_scenarios_ranked_by_absolute_impact() -> None:
    requirements = [_requirement(f"r{i}") for i in range(5)]
    statuses = {
        f"r{i}": (
            RequirementMatchStatus.MATCHED if i % 2 == 0
            else RequirementMatchStatus.UNMATCHED
        )
        for i in range(5)
    }
    result = CounterfactualAnalyzer().analyze(
        requirements=requirements, matching=_matching(statuses)
    )

    assert result is not None
    deltas = [abs(s.score_delta) for s in result.scenarios]
    assert deltas == sorted(deltas, reverse=True)

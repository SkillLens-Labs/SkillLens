from __future__ import annotations

from pydantic import BaseModel, Field

from backend.app.domain.matching import (
    JobRequirement,
    MatchingResult,
    RequirementMatchStatus,
)
from backend.app.analysis.shapley import ShapleyAttributionAnalyzer


from backend.app.domain.xai import (  # noqa: F401 re-exported
    CounterfactualResult,
    CounterfactualScenario,
)


class CounterfactualAnalyzer:
    """
    Counterfactual explanations by re-scoring.

    For each requirement the scorer re-runs the identical weighted-dimension
    aggregation with that requirement's status changed. Because the scoring
    function is deterministic, the projected score is exact, not an
    estimate. This is the counterfactual paradigm of XAI: explanations
    defined by minimal model inputs changes and their measured output
    change.
    """

    ENGINE_VERSION = "counterfactual-scoring-v1"

    _STATUS_VALUES = ShapleyAttributionAnalyzer._STATUS_VALUES

    def analyze(
        self,
        *,
        requirements: list[JobRequirement],
        matching: MatchingResult,
        limit: int = 12,
    ) -> CounterfactualResult | None:
        dimension_of, value_of = ShapleyAttributionAnalyzer()._build_players(
            requirements=requirements, matching=matching
        )
        if not value_of:
            return None

        available = sorted(set(dimension_of.values()))
        weights = ShapleyAttributionAnalyzer._WEIGHTS

        def overall(player_values: dict[str, float]) -> float:
            weighted_sum = 0.0
            total_weight = 0.0
            for dimension in available:
                members = [
                    req_id
                    for req_id, dim in dimension_of.items()
                    if dim == dimension
                ]
                values = [player_values.get(req_id, 0.0) for req_id in members]
                dimension_score = sum(values) / len(members) if members else 0.0
                weight = weights[dimension]
                weighted_sum += dimension_score * weight
                total_weight += weight
            if not total_weight:
                return 0.0
            return (weighted_sum / total_weight) * 100.0

        baseline = overall(value_of)
        alignment_by_id = {
            alignment.requirement_id: alignment
            for alignment in matching.requirement_alignments
        }
        requirement_by_id = {r.requirement_id: r for r in requirements}

        scenarios: list[CounterfactualScenario] = []
        for req_id, current_value in value_of.items():
            requirement = requirement_by_id[req_id]
            alignment = alignment_by_id[req_id]

            for scenario, counterfactual_value in (
                ("add", 1.0),
                ("remove", 0.0),
            ):
                if scenario == "add" and current_value >= 1.0:
                    continue  # already fully matched
                if scenario == "remove" and current_value <= 0.0:
                    continue  # already unmatched

                modified = dict(value_of)
                modified[req_id] = counterfactual_value
                projected = overall(modified)
                scenarios.append(
                    CounterfactualScenario(
                        requirement_id=req_id,
                        text=requirement.text,
                        dimension=dimension_of[req_id],
                        scenario=scenario,
                        current_status=alignment.status.value,
                        current_status_value=current_value,
                        counterfactual_status_value=counterfactual_value,
                        current_score=round(baseline, 2),
                        counterfactual_score=round(projected, 2),
                        score_delta=round(projected - baseline, 2),
                    )
                )

        scenarios.sort(key=lambda s: abs(s.score_delta), reverse=True)
        return CounterfactualResult(
            baseline_score=round(baseline, 2),
            engine_version=self.ENGINE_VERSION,
            scenarios=scenarios[:limit],
        )

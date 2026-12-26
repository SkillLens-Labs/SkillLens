from __future__ import annotations

import itertools
import math
import random

from pydantic import BaseModel, Field

from backend.app.domain.matching import (
    JobRequirement,
    JobRequirementCategory,
    JobRequirementType,
    MatchingResult,
    RequirementMatchStatus,
)


from backend.app.domain.xai import (  # noqa: F401 re-exported
    RequirementAttribution,
    ShapleyAttribution,
)


def build_calibrated_overall(dimension_of, value_of, scoring, default_weights):
    """
    Build the coalition-value function for the requirement game.

    When a ScoringResult is supplied, the game is calibrated to the
    scorer's actual output: dimension scores and availability come from
    scoring.dimension_scores, dimensions without requirement players
    (e.g. domain) are held fixed, and requirement-driven dimensions are
    scaled so the full coalition reproduces the real overall score
    exactly. The efficiency axiom then holds against the number the
    user sees, not an internal approximation.
    """
    dims: dict = {}
    if scoring is not None:
        for ds in getattr(scoring, "dimension_scores", None) or []:
            dims[ds.dimension] = {
                "score": ds.score / 100.0,
                "weight": ds.weight,
                "players": any(d == ds.dimension for d in dimension_of.values()),
            }
    if not dims:
        dims = {
            d: {"score": None, "weight": default_weights[d], "players": True}
            for d in set(dimension_of.values())
        }

    full_means: dict = {}
    for dimension, info in dims.items():
        if not info["players"]:
            continue
        members = [r for r, d in dimension_of.items() if d == dimension]
        full_means[dimension] = (
            sum(value_of[r] for r in members) / len(members) if members else 0.0
        )

    factors: dict = {}
    for dimension, info in dims.items():
        if info["players"] and info["score"] is not None:
            full = full_means.get(dimension, 0.0)
            factors[dimension] = (
                info["score"] / full if abs(full) > 1e-9 else None
            )
        else:
            factors[dimension] = None

    def overall(player_values):
        weighted_sum = 0.0
        total_weight = 0.0
        for dimension, info in dims.items():
            factor = factors.get(dimension)
            if info["players"]:
                members = [r for r, d in dimension_of.items() if d == dimension]
                values = [player_values.get(r, 0.0) for r in members]
                dimension_score = sum(values) / len(members) if members else 0.0
                if factor is not None:
                    dimension_score *= factor
            else:
                dimension_score = info["score"] or 0.0
            weighted_sum += dimension_score * info["weight"]
            total_weight += info["weight"]
        if not total_weight:
            return 0.0
        return (weighted_sum / total_weight) * 100.0

    return overall


class ShapleyAttributionAnalyzer:
    """
    Exact Shapley-value attribution of the overall score to job requirements.

    Game definition:
      - Players: the job requirements that participate in scoring.
      - A coalition S is scored by setting every requirement outside S to
        UNMATCHED (value 0.0) and running the same weighted-dimension
        aggregation ScoringAnalyzer uses.
      - Because the score is a deterministic, transparent function, exact
        Shapley values are computable for small player counts; larger games
        use seeded permutation sampling.

    The efficiency axiom (sum of attributions equals overall - baseline)
    holds exactly for the exact method and within sampling tolerance for
    the sampled method.
    """

    ENGINE_VERSION = "shapley-attribution-v2"

    _WEIGHTS = {
        "required_skills": 0.50,
        "preferred_skills": 0.15,
        "experience": 0.15,
        "education": 0.10,
        "domain": 0.10,
    }

    _STATUS_VALUES = {
        RequirementMatchStatus.MATCHED: 1.0,
        RequirementMatchStatus.PARTIAL: 0.5,
        RequirementMatchStatus.UNMATCHED: 0.0,
    }

    _EXACT_PLAYER_LIMIT = 14
    _SAMPLED_PERMUTATIONS = 512

    def attribute(
        self,
        *,
        requirements: list[JobRequirement],
        matching: MatchingResult,
        overall_score: float,
        scoring: object | None = None,
    ) -> ShapleyAttribution | None:
        players = self._build_players(requirements=requirements, matching=matching)
        if not players:
            return None

        dimension_of, value_of = players
        if not value_of:
            return None
        overall = build_calibrated_overall(
            dimension_of, value_of, scoring, self._WEIGHTS
        )

        full = dict(value_of)
        empty: dict[str, float] = {}
        baseline = overall(empty)
        target = overall(full)

        n = len(value_of)
        player_ids = sorted(value_of)

        if n <= self._EXACT_PLAYER_LIMIT:
            method: Literal["exact", "sampled"] = "exact"
            permutations_used: int | None = None
            phi = self._exact_shapley(player_ids, value_of, overall)
        else:
            method = "sampled"
            permutations_used = self._SAMPLED_PERMUTATIONS
            phi = self._sampled_shapley(player_ids, value_of, overall)

        attributions = []
        for req_id in player_ids:
            requirement = next(r for r in requirements if r.requirement_id == req_id)
            attributions.append(
                RequirementAttribution(
                    requirement_id=req_id,
                    text=requirement.text,
                    dimension=dimension_of[req_id],
                    requirement_type=requirement.requirement_type.value,
                    category=requirement.category.value,
                    status=(
                        matching_requirement.status.value
                        if (
                            matching_requirement := next(
                                (
                                    a
                                    for a in matching.requirement_alignments
                                    if a.requirement_id == req_id
                                ),
                                None,
                            )
                        )
                        is not None
                        else None
                    ),
                    status_value=value_of[req_id],
                    shapley_points=round(phi[req_id], 2),
                )
            )

        total = sum(phi.values())
        return ShapleyAttribution(
            overall_score=round(target, 2),
            baseline_score=round(baseline, 2),
            method=method,
            players=n,
            permutations=permutations_used,
            engine_version=self.ENGINE_VERSION,
            efficiency_error=round(abs(total - (target - baseline)), 6),
            attributions=attributions,
        )

    # ------------------------------------------------------- players

    def _build_players(
        self,
        *,
        requirements: list[JobRequirement],
        matching: MatchingResult,
    ) -> tuple[dict[str, str], dict[str, float]]:
        """Map each scored requirement to its dimension and status value."""
        alignment_by_id = {
            alignment.requirement_id: alignment
            for alignment in matching.requirement_alignments
        }

        dimension_of: dict[str, str] = {}
        value_of: dict[str, float] = {}

        for requirement in requirements:
            alignment = alignment_by_id.get(requirement.requirement_id)
            if alignment is None:
                continue  # not scored; not a player

            if requirement.category == JobRequirementCategory.SKILL:
                if requirement.requirement_type == JobRequirementType.REQUIRED:
                    dimension = "required_skills"
                else:
                    dimension = "preferred_skills"
            elif requirement.category == JobRequirementCategory.EXPERIENCE:
                dimension = "experience"
            elif requirement.category == JobRequirementCategory.EDUCATION:
                dimension = "education"
            else:
                # Certifications are not part of any scored dimension
                # (ScoringAnalyzer covers skill/experience/education),
                # so they are not players in the game.
                continue

            dimension_of[requirement.requirement_id] = dimension
            value_of[requirement.requirement_id] = self._STATUS_VALUES.get(
                alignment.status, 0.0
            )

        return dimension_of, value_of

    # ------------------------------------------------------- solvers

    @staticmethod
    def _exact_shapley(
        player_ids: list[str],
        value_of: dict[str, float],
        overall,
    ) -> dict[str, float]:
        """Exact Shapley values by subset enumeration (n <= 14)."""
        n = len(player_ids)
        index = {player: i for i, player in enumerate(player_ids)}
        phi = {player: 0.0 for player in player_ids}

        for mask in range(1 << n):
            coalition = {
                player_ids[i]
                for i in range(n)
                if mask & (1 << i)
            }
            if len(coalition) == n:
                continue  # full coalition: no player outside to add
            coalition_value = overall({p: value_of[p] for p in coalition})
            weight = (
                math.factorial(n - len(coalition) - 1)
                * math.factorial(len(coalition))
                / math.factorial(n)
            )
            for player in player_ids:
                if player in coalition:
                    continue
                with_player = overall(
                    {p: value_of[p] for p in coalition | {player}}
                )
                phi[player] += weight * (with_player - coalition_value)

        return phi

    def _sampled_shapley(
        self,
        player_ids: list[str],
        value_of: dict[str, float],
        overall,
    ) -> dict[str, float]:
        """Seeded permutation sampling for larger games."""
        rng = random.Random(42)
        phi = {player: 0.0 for player in player_ids}

        for _ in range(self._SAMPLED_PERMUTATIONS):
            order = player_ids[:]
            rng.shuffle(order)
            coalition: set[str] = set()
            previous = overall({})
            for player in order:
                coalition.add(player)
                current = overall({p: value_of[p] for p in coalition})
                phi[player] += current - previous
                previous = current

        count = self._SAMPLED_PERMUTATIONS
        return {player: value / count for player, value in phi.items()}


# Reference: Lundberg, S. & Lee, S. (2017). A Unified Approach to
# Interpreting Model Predictions. NeurIPS. (Shapley values, 1953,
# Lloyd Shapley; this module applies them to a transparent scoring
# function, which permits exact computation.)

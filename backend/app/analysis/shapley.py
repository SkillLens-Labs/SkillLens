from __future__ import annotations

import itertools
import math
import random
from typing import Literal

from pydantic import BaseModel, Field

from backend.app.domain.matching import (
    JobRequirement,
    JobRequirementCategory,
    JobRequirementType,
    MatchingResult,
    RequirementMatchStatus,
)


class RequirementAttribution(BaseModel):
    """Shapley attribution of the overall score to one requirement."""

    requirement_id: str
    text: str | None = None
    dimension: str
    requirement_type: str | None = None
    category: str | None = None
    status: str | None = None
    status_value: float = Field(description="1.0 matched, 0.5 partial, 0.0 unmatched")
    shapley_points: float = Field(
        description="Marginal contribution to the overall score, in points (0-100)."
    )


class ShapleyAttribution(BaseModel):
    """Exact or sampled Shapley attribution of the overall score."""

    overall_score: float
    baseline_score: float = Field(description="Score with every requirement unmatched.")
    method: Literal["exact", "sampled"]
    players: int
    permutations: int | None = None
    engine_version: str
    efficiency_error: float = Field(
        description="|sum(shapley) - (overall - baseline)|; ~0 by the efficiency axiom."
    )
    attributions: list[RequirementAttribution]

    def summary_lines(self) -> list[str]:
        """Human-readable explanation lines, strongest contributions first."""
        ordered = sorted(self.attributions, key=lambda a: abs(a.shapley_points), reverse=True)
        lines = []
        for a in ordered:
            if abs(a.shapley_points) < 0.05:
                continue
            sign = "+" if a.shapley_points >= 0 else ""
            lines.append(
                f"{a.text or a.requirement_id}: {sign}{a.shapley_points:.1f} pts "
                f"({a.status or 'unknown'})"
            )
        return lines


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

    ENGINE_VERSION = "shapley-attribution-v1"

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
    ) -> ShapleyAttribution | None:
        players = self._build_players(requirements=requirements, matching=matching)
        if not players:
            return None

        dimension_of, value_of = players
        available = sorted({dimension_of[req_id] for req_id in value_of})

        def overall(player_values: dict[str, float]) -> float:
            """Weighted-dimension aggregate, mirroring ScoringAnalyzer."""
            weighted_sum = 0.0
            total_weight = 0.0
            for dimension in available:
                members = [
                    req_id
                    for req_id, dim in dimension_of.items()
                    if dim == dimension
                ]
                coalition_values = [
                    player_values.get(req_id, 0.0) for req_id in members
                ]
                # Membership in the game, not coalition size, decides
                # availability: the JD defines which dimensions exist.
                dimension_score = (
                    sum(coalition_values) / len(members) if members else 0.0
                )
                weight = self._WEIGHTS[dimension]
                weighted_sum += dimension_score * weight
                total_weight += weight
            if not total_weight:
                return 0.0
            return (weighted_sum / total_weight) * 100.0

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
                # Certifications participate in preferred_skills; the
                # domain dimension is driven by job skills, not
                # requirement alignments, so it has no players here.
                dimension = "preferred_skills"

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

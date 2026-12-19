from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from backend.app.domain.confidence import Confidence
from backend.app.domain.evidence import Evidence


class SkillExplanation(BaseModel):
    """Explanation associated with an individual skill result."""

    skill_id: str
    explanation: str
    evidence: list[Evidence] = Field(default_factory=list)
    confidence: Confidence | None = None


class EvidenceMapEntry(BaseModel):
    """Maps an analytical result to supporting evidence."""

    result_type: str
    result_id: str
    evidence: list[Evidence] = Field(default_factory=list)


class XAIResult(BaseModel):
    """Canonical explainability output.

    XAI explains existing analytical results and does not recalculate them.
    """

    overall_explanation: str | None = None
    score_explanation: str | None = None

    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)

    matched_skill_explanations: list[SkillExplanation] = Field(default_factory=list)
    missing_skill_explanations: list[SkillExplanation] = Field(default_factory=list)
    partial_match_explanations: list[SkillExplanation] = Field(default_factory=list)

    evidence_map: list[EvidenceMapEntry] = Field(default_factory=list)

    # Exact Shapley attribution of the overall score to job
    # requirements (see backend.app.analysis.shapley).
    shapley_attribution: ShapleyAttribution | None = None

    # Word-level decomposition of semantic skill matches
    # (see backend.app.analysis.embedding_attribution).
    semantic_attribution: list[SemanticMatchAttribution] = Field(default_factory=list)

    # Counterfactual re-scoring scenarios
    # (see backend.app.analysis.counterfactual).
    counterfactuals: CounterfactualResult | None = None

    confidence: Confidence | None = None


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
    attributions: list[RequirementAttribution] = Field(default_factory=list)

    def summary_lines(self) -> list[str]:
        """Human-readable explanation lines, strongest contributions first."""
        ordered = sorted(
            self.attributions, key=lambda a: abs(a.shapley_points), reverse=True
        )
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


class SemanticMatchAttribution(BaseModel):
    """Word-level decomposition of one semantic skill match."""

    resume_skill_id: str
    job_skill_id: str
    resume_name: str
    job_name: str
    similarity: float
    model_name: str
    engine_version: str
    resume_word_shares: dict[str, float] = Field(default_factory=dict)
    job_word_shares: dict[str, float] = Field(default_factory=dict)
    pairs: list[PairContribution] = Field(default_factory=list)

    def summary_lines(self) -> list[str]:
        ordered = sorted(self.pairs, key=lambda x: abs(x.share), reverse=True)
        return [
            f"'{x.resume_word}' x '{x.job_word}': "
            f"{'+' if x.share >= 0 else ''}{x.share * 100:.0f}% of the similarity"
            for x in ordered[:5]
        ]


class PairContribution(BaseModel):
    resume_word: str
    job_word: str
    contribution: float
    share: float


class CounterfactualScenario(BaseModel):
    """Projected score under a hypothetical change to one requirement."""

    requirement_id: str
    text: str | None = None
    dimension: str
    scenario: str = Field(description="'add' (fully proven) or 'remove' (zeroed)")
    current_status: str | None = None
    current_status_value: float
    counterfactual_status_value: float
    current_score: float
    counterfactual_score: float
    score_delta: float


class CounterfactualResult(BaseModel):
    """Counterfactual re-scoring of the overall score."""

    baseline_score: float
    engine_version: str
    scenarios: list[CounterfactualScenario] = Field(default_factory=list)

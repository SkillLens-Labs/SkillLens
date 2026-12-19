from backend.app.analysis.skill_matcher import SkillMatcher
from backend.app.domain.xai import (  # noqa: F401
    PairContribution,
    SemanticMatchAttribution,
)

# Internal alias: the analyzer builds PairContribution models directly.
WordPairContribution = PairContribution



class EmbeddingAttributionAnalyzer:
    """
    Decomposes a semantic skill-match similarity across the words of the
    two skill names, using the same encoder as the matcher.

    For word vectors e_i (resume) and f_j (job), the similarity is
    approximated by the mean-pooling identity

        cos(A, B) ~= (1/n m) * sum_i,j (e_i . f_j)

    Each (i, j) term is a word-pair contribution; contributions are
    renormalized so they sum EXACTLY to the model's similarity. This
    keeps the decomposition axiom-consistent while acknowledging that
    MiniLM pools wordpiece (not word) embeddings.
    """

    ENGINE_VERSION = "embedding-attribution-v1"

    def __init__(self, *, model_name: str = "all-MiniLM-L6-v2", encoder=None) -> None:
        self.model_name = model_name
        self._encoder = encoder

    # ------------------------------------------------------------ API

    def attribute(
        self,
        *,
        resume_skill_id: str,
        job_skill_id: str,
        resume_name: str,
        job_name: str,
        similarity: float | None = None,
    ) -> SemanticMatchAttribution | None:
        resume_words = resume_name.split()
        job_words = job_name.split()
        if not resume_words or not job_words:
            return None

        encoder = self._encoder or SkillMatcher._get_encoder(self.model_name)

        vectors = encoder.encode(
            resume_words + job_words,
            normalize_embeddings=True,
        )
        resume_vecs = vectors[: len(resume_words)]
        job_vecs = vectors[len(resume_words):]

        if similarity is None:
            name_vectors = encoder.encode(
                [resume_name, job_name], normalize_embeddings=True
            )
            similarity = float(
                sum(
                    left * right
                    for left, right in zip(name_vectors[0], name_vectors[1])
                )
            )
        similarity = max(0.0, min(1.0, similarity))

        # Mean-pooling identity over word-level embeddings.
        mean_dot = self._mean_dot(resume_vecs, job_vecs)
        if abs(mean_dot) < 1e-9:
            return None
        scale = similarity / mean_dot

        pairs: list[WordPairContribution] = []
        for i, resume_word in enumerate(resume_words):
            for j, job_word in enumerate(job_words):
                raw = float(sum(a * b for a, b in zip(resume_vecs[i], job_vecs[j])))
                contribution = raw * scale / (len(resume_words) * len(job_words))
                pairs.append(
                    WordPairContribution(
                        resume_word=resume_word,
                        job_word=job_word,
                        contribution=contribution,
                        share=(contribution / similarity) if similarity else 0.0,
                    )
                )

        resume_shares = self._aggregate(pairs, key="resume", similarity=similarity)
        job_shares = self._aggregate(pairs, key="job", similarity=similarity)

        return SemanticMatchAttribution(
            resume_skill_id=resume_skill_id,
            job_skill_id=job_skill_id,
            resume_name=resume_name,
            job_name=job_name,
            similarity=similarity,
            model_name=self.model_name,
            engine_version=self.ENGINE_VERSION,
            resume_word_shares=resume_shares,
            job_word_shares=job_shares,
            pairs=[
                PairContribution(
                    resume_word=pair.resume_word,
                    job_word=pair.job_word,
                    contribution=pair.contribution,
                    share=pair.share,
                )
                for pair in pairs
            ],
        )

    def rank_evidence(
        self,
        *,
        evidence_texts: list[str],
        target_name: str,
        limit: int = 3,
    ) -> list[tuple[str, float]]:
        """Rank evidence sentences by embedding similarity to the job skill."""
        if not evidence_texts:
            return []
        encoder = self._encoder or SkillMatcher._get_encoder(self.model_name)
        vectors = encoder.encode(
            evidence_texts + [target_name], normalize_embeddings=True
        )
        target = vectors[-1]
        scored = [
            (
                text,
                max(
                    0.0,
                    min(
                        1.0,
                        float(
                            sum(
                                a * b
                                for a, b in zip(vectors[index], target)
                            )
                        ),
                    ),
                ),
            )
            for index, text in enumerate(evidence_texts)
        ]
        scored.sort(key=lambda item: item[1], reverse=True)
        return scored[:limit]

    @staticmethod
    def encoder_is_warm(model_name: str = "all-MiniLM-L6-v2") -> bool:
        """True when the shared encoder is already loaded in this process.

        Attribution reuses the matcher's cached encoder and never loads a
        model on demand, so cold unit tests stay fast and offline.
        """
        try:
            return SkillMatcher._get_encoder.cache_info().currsize > 0
        except Exception:
            return False

    # ------------------------------------------------------- helpers

    @staticmethod
    def _mean_dot(resume_vecs, job_vecs) -> float:
        n = len(resume_vecs)
        m = len(job_vecs)
        total = 0.0
        for i in range(n):
            for j in range(m):
                total += float(
                    sum(a * b for a, b in zip(resume_vecs[i], job_vecs[j]))
                )
        return total / (n * m)

    @staticmethod
    def _aggregate(
        pairs: list[WordPairContribution],
        *,
        key: str,
        similarity: float,
    ) -> dict[str, float]:
        shares: dict[str, float] = {}
        for pair in pairs:
            word = pair.resume_word if key == "resume" else pair.job_word
            shares[word] = shares.get(word, 0.0) + pair.share
        return shares

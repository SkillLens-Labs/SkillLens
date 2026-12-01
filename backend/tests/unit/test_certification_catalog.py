"""Unit tests for the certification/course catalog engine."""

from __future__ import annotations

from backend.app.analysis.certification_catalog import (
    CATALOG,
    CertificationRecommender,
)


class TestCatalogIntegrity:
    def test_every_entry_has_meta(self) -> None:
        for resource in CATALOG:
            assert resource.resource_kind in {"certification", "course"}
            assert resource.level in {"beginner", "intermediate", "advanced"}
            assert resource.name and resource.provider and resource.skills

    def test_no_entry_covers_the_same_skill_twice_in_one_row(self) -> None:
        for resource in CATALOG:
            assert len(resource.skills) == len(set(resource.skills))


class TestLookup:
    def setup_method(self) -> None:
        self.recommender = CertificationRecommender()

    def test_aws_has_certifications(self) -> None:
        resources = self.recommender.resources_for_skill("aws")
        assert resources
        assert any(r.resource_kind == "certification" for r in resources)
        assert any("Amazon Web Services" == r.provider for r in resources)

    def test_raw_alias_resolves_through_taxonomy(self) -> None:
        resources = self.recommender.resources_for_canonical_or_raw("GCP")
        assert resources

    def test_unknown_skill_has_no_resources(self) -> None:
        assert self.recommender.resources_for_skill("underwater basket weaving") == ()
        assert self.recommender.resources_for_canonical_or_raw("xyzzy") == ()

    def test_lookup_is_deterministic(self) -> None:
        first = self.recommender.resources_for_skill("machine learning")
        second = self.recommender.resources_for_skill("machine learning")
        assert first == second

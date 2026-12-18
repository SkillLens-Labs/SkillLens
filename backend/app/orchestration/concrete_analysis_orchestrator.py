from __future__ import annotations

from time import perf_counter
from uuid import uuid4

from backend.app.analysis.ats_intelligence import ATSIntelligenceAnalyzer
from backend.app.analysis.career_intelligence import (
    ENGINE_VERSION as CAREER_INTELLIGENCE_ENGINE_VERSION,
    CareerIntelligenceAnalyzer,
)
from backend.app.analysis.gaps import GapAnalyzer
from backend.app.analysis.scoring import ScoringAnalyzer
from backend.app.analysis.xai import XAIAnalyzer
from backend.app.analysis.esco_mapper import ESCOMapper
from backend.app.analysis.jd_profile_builder import JDProfileBuilder
from backend.app.analysis.jd_requirement_extractor import JDRequirementExtractor
from backend.app.analysis.jd_skill_extractor import JDSkillExtractor
from backend.app.analysis.jd_skill_normalizer import JDSkillNormalizer
from backend.app.analysis.jd_structure import JDStructureInterpreter
from backend.app.domain.recommendations import Recommendation
from backend.app.analysis.recommendation_intelligence import (
    ENGINE_VERSION as RECOMMENDATION_INTELLIGENCE_ENGINE_VERSION,
    RecommendationIntelligence,
)
from backend.app.analysis.recommendation_llm_enhancer import (
    RecommendationLLMEnhancer,
)
from backend.app.analysis.resume_profile_builder import ResumeProfileBuilder
from backend.app.analysis.requirement_aligner import RequirementAligner
from backend.app.analysis.resume_quality import ResumeQualityAnalyzer
from backend.app.analysis.resume_language_quality import ResumeLanguageQualityAnalyzer
from backend.app.analysis.resume_improvement_prompt import ResumeImprovementPromptGenerator
from backend.app.analysis.resume_structure import ResumeStructureInterpreter
from backend.app.analysis.skill_extractor import SkillExtractor
from backend.app.analysis.skill_matcher import SkillMatcher
from backend.app.analysis.skill_normalizer import SkillNormalizer
from backend.app.core.config import get_settings
from backend.app.domain.analysis import (
    AnalysisInput,
    AnalysisMetadata,
    AnalysisMode,
    AnalysisResult,
    AnalysisStatus,
)
from backend.app.infrastructure.llm import OllamaClient
from backend.app.infrastructure.analysis_store import AnalysisStore
from backend.app.infrastructure.parsers.document_processor import DocumentProcessor
from backend.app.schemas.requests import (
    JobDescriptionDocumentInput,
    ResumeAnalysisRequest,
    ResumeDocumentInput,
    ResumeJDAnalysisRequest,
)
from backend.app.orchestration.analysis_orchestrator import AnalysisOrchestrator


class ConcreteAnalysisOrchestrator(AnalysisOrchestrator):
    """Concrete Phase 6 orchestrator for resume and job-description analysis."""

    ENGINE_VERSION = "phase7-orchestrator-v1"

    def __init__(
        self,
        *,
        document_processor: DocumentProcessor | None = None,
        structure_interpreter: ResumeStructureInterpreter | None = None,
        skill_extractor: SkillExtractor | None = None,
        skill_normalizer: SkillNormalizer | None = None,
        esco_mapper: ESCOMapper | None = None,
        profile_builder: ResumeProfileBuilder | None = None,
        quality_analyzer: ResumeQualityAnalyzer | None = None,
        language_quality_analyzer: ResumeLanguageQualityAnalyzer | None = None,
        resume_improvement_prompt_generator: ResumeImprovementPromptGenerator | None = None,
        ats_analyzer: ATSIntelligenceAnalyzer | None = None,
        career_intelligence_analyzer: CareerIntelligenceAnalyzer | None = None,
        jd_structure_interpreter: JDStructureInterpreter | None = None,
        jd_requirement_extractor: JDRequirementExtractor | None = None,
        jd_skill_extractor: JDSkillExtractor | None = None,
        jd_skill_normalizer: JDSkillNormalizer | None = None,
        jd_profile_builder: JDProfileBuilder | None = None,
        skill_matcher: SkillMatcher | None = None,
        requirement_aligner: RequirementAligner | None = None,
        gap_analyzer: GapAnalyzer | None = None,
        scoring_analyzer: ScoringAnalyzer | None = None,
        xai_analyzer: XAIAnalyzer | None = None,
        recommendation_intelligence: RecommendationIntelligence | None = None,
        recommendation_llm_enhancer: RecommendationLLMEnhancer | None = None,
        analysis_store: AnalysisStore | None = None,
    ) -> None:
        self._document_processor = document_processor or DocumentProcessor()
        self._structure_interpreter = (
            structure_interpreter or ResumeStructureInterpreter()
        )
        self._skill_extractor = skill_extractor or SkillExtractor()
        self._skill_normalizer = skill_normalizer or SkillNormalizer()
        self._esco_mapper = esco_mapper or ESCOMapper()
        self._profile_builder = profile_builder or ResumeProfileBuilder()
        self._quality_analyzer = quality_analyzer or ResumeQualityAnalyzer()
        self._language_quality_analyzer = (
            language_quality_analyzer or ResumeLanguageQualityAnalyzer()
        )
        self._resume_improvement_prompt_generator = (
            resume_improvement_prompt_generator
            or ResumeImprovementPromptGenerator()
        )
        self._ats_analyzer = ats_analyzer or ATSIntelligenceAnalyzer()
        self._career_intelligence_analyzer = (
            career_intelligence_analyzer or CareerIntelligenceAnalyzer()
        )
        self._jd_structure_interpreter = (
            jd_structure_interpreter or JDStructureInterpreter()
        )
        self._jd_requirement_extractor = (
            jd_requirement_extractor or JDRequirementExtractor()
        )
        self._jd_skill_extractor = jd_skill_extractor or JDSkillExtractor()
        self._jd_skill_normalizer = jd_skill_normalizer or JDSkillNormalizer()
        self._jd_profile_builder = jd_profile_builder or JDProfileBuilder()
        self._skill_matcher = skill_matcher or SkillMatcher()
        self._requirement_aligner = requirement_aligner or RequirementAligner()
        self._gap_analyzer = gap_analyzer or GapAnalyzer()
        self._scoring_analyzer = scoring_analyzer or ScoringAnalyzer()
        self._xai_analyzer = xai_analyzer or XAIAnalyzer()
        self._recommendation_intelligence = (
            recommendation_intelligence or RecommendationIntelligence()
        )

        if recommendation_llm_enhancer is not None:
            self._recommendation_llm_enhancer = recommendation_llm_enhancer
        else:
            settings = get_settings()

            if settings.ollama_enabled:
                self._recommendation_llm_enhancer = RecommendationLLMEnhancer(
                    OllamaClient(
                        base_url=settings.ollama_base_url,
                        model=settings.ollama_model,
                        timeout_seconds=settings.ollama_timeout_seconds,
                    )
                )
            else:
                self._recommendation_llm_enhancer = None

        # Completed analyses persist to SQLite (survives restarts);
        # inject AnalysisStore(db_path=None) for a pure in-memory store.
        self._analyses: AnalysisStore = (
            analysis_store
            if analysis_store is not None
            else AnalysisStore(
                db_path=getattr(
                    get_settings(), "analysis_db_path", "skilllens.db"
                )
            )
        )

    def _enhance_recommendations(
        self,
        recommendations: list[Recommendation],
    ) -> list[Recommendation]:
        """
        Optionally enhance recommendation wording using the configured
        local LLM.

        Recommendation selection, analytical classification, scoring,
        priority, impact, confidence, evidence, and ranking remain
        deterministic and authoritative.
        """

        if self._recommendation_llm_enhancer is None:
            return recommendations

        return [
            self._recommendation_llm_enhancer.enhance(recommendation)
            for recommendation in recommendations
        ]

    def analyze_resume(
        self,
        document_input: ResumeDocumentInput,
        request: ResumeAnalysisRequest,
    ) -> AnalysisResult:
        """Run the complete Phase 4 resume-only analysis pipeline."""
        started = perf_counter()

        document = self._document_processor.process(
            filename=document_input.filename,
            content=document_input.content,
            content_type=document_input.content_type,
        )
        structured_resume = self._structure_interpreter.interpret(document)
        extraction = self._skill_extractor.extract(structured_resume)
        normalized_skills = self._skill_normalizer.normalize_many(
            extraction.mentions
        )
        esco_results = self._esco_mapper.map_many(normalized_skills)
        resume_profile = self._profile_builder.build(
            structured_resume,
            normalized_skills,
            esco_results,
        )
        resume_quality = self._quality_analyzer.analyze(
            structured_resume,
            resume_profile,
        )
        language_quality = self._language_quality_analyzer.analyze(
            parsed_document=document,
            structured_resume=structured_resume,
        )
        ats_intelligence = self._ats_analyzer.analyze(
            document,
            structured_resume,
            resume_profile,
        )


        career_intelligence = None
        if request.options.include_career_intelligence:
            career_intelligence = self._career_intelligence_analyzer.analyze(
                resume_profile=resume_profile,
                structured_resume=structured_resume,
            )

        recommendations = []
        if request.options.include_recommendations:
            recommendations = self._recommendation_intelligence.generate(
                resume_profile=resume_profile,
                career_intelligence=career_intelligence,
            )
            recommendations = self._enhance_recommendations(recommendations)

        processing_time_ms = max(
            0,
            round((perf_counter() - started) * 1000),
        )

        warnings = (
            *resume_quality.warnings,
            *ats_intelligence.warnings,
            *language_quality.warnings,
        )

        engine_versions = {
            "orchestrator": self.ENGINE_VERSION,
            "profile_builder": self._profile_builder.BUILDER_VERSION,
            "resume_quality": self._quality_analyzer.ENGINE_VERSION,
            "language_quality": self._language_quality_analyzer.ENGINE_VERSION,
            "resume_improvement_prompt": self._resume_improvement_prompt_generator.ENGINE_VERSION,
            "ats_intelligence": self._ats_analyzer.ENGINE_VERSION,
        }

        if career_intelligence is not None:
            engine_versions["career_intelligence"] = (
                CAREER_INTELLIGENCE_ENGINE_VERSION
            )

        if request.options.include_recommendations:
            engine_versions["recommendation_intelligence"] = (
                RECOMMENDATION_INTELLIGENCE_ENGINE_VERSION
            )

        if (
            request.options.include_recommendations
            and self._recommendation_llm_enhancer is not None
        ):
            engine_versions["recommendation_llm_enhancer"] = (
                self._recommendation_llm_enhancer.ENGINE_VERSION
            )

        analysis_id = str(uuid4())

        result = AnalysisResult(
            analysis_id=analysis_id,
            analysis_mode=AnalysisMode.RESUME_ONLY,
            status=AnalysisStatus.COMPLETED,
            input=AnalysisInput(
                resume_document_id=document.document_id,
            ),
            resume_profile=resume_profile,
            resume_quality=resume_quality,
            ats_intelligence=ats_intelligence,
            language_quality=language_quality,
            career_intelligence=career_intelligence,
            recommendations=recommendations,
            metadata=AnalysisMetadata(
                engine_versions=engine_versions,
                processing_time_ms=processing_time_ms,
                warnings=warnings,
                extra={
                    "source": (
                        request.client_metadata.source
                        if request.client_metadata
                        else None
                    ),
                    "session_id": (
                        request.client_metadata.session_id
                        if request.client_metadata
                        else None
                    ),
                },
            ),
        )

        result = result.model_copy(
            update={
                "resume_improvement_prompt": (
                    self._resume_improvement_prompt_generator.generate(result)
                )
            }
        )
        self._analyses.set(
            analysis_id,
            result,
            browser_id=getattr(request, "browser_id", None),
        )
        return result

    def analyze_resume_jd(
        self,
        resume_input: ResumeDocumentInput,
        job_description_input: JobDescriptionDocumentInput,
        request: ResumeJDAnalysisRequest,
    ) -> AnalysisResult:
        """Run the Phase 5 resume + job-description analysis pipeline."""
        started = perf_counter()

        resume_document = self._document_processor.process(
            filename=resume_input.filename,
            content=resume_input.content,
            content_type=resume_input.content_type,
        )
        structured_resume = self._structure_interpreter.interpret(resume_document)
        resume_extraction = self._skill_extractor.extract(structured_resume)
        resume_normalized_skills = self._skill_normalizer.normalize_many(
            resume_extraction.mentions
        )
        resume_esco_results = self._esco_mapper.map_many(
            resume_normalized_skills
        )
        resume_profile = self._profile_builder.build(
            structured_resume,
            resume_normalized_skills,
            resume_esco_results,
        )

        resume_quality = self._quality_analyzer.analyze(
            structured_resume,
            resume_profile,
        )

        language_quality = self._language_quality_analyzer.analyze(
            parsed_document=resume_document,
            structured_resume=structured_resume,
        )

        ats_intelligence = self._ats_analyzer.analyze(
            resume_document,
            structured_resume,
            resume_profile,
        )

        career_intelligence = None
        if request.options.include_career_intelligence:
            career_intelligence = self._career_intelligence_analyzer.analyze(
                resume_profile=resume_profile,
                structured_resume=structured_resume,
            )

        job_document = self._document_processor.process(
            filename=job_description_input.filename,
            content=job_description_input.content,
            content_type=job_description_input.content_type,
        )
        structured_job = self._jd_structure_interpreter.interpret(job_document)
        requirements = tuple(
            self._jd_requirement_extractor.extract(structured_job)
        )
        jd_extraction = self._jd_skill_extractor.extract(structured_job)
        jd_normalized_skills = self._jd_skill_normalizer.normalize_many(
            jd_extraction.mentions
        )
        jd_esco_results = self._esco_mapper.map_many(jd_normalized_skills)
        jd_build = self._jd_profile_builder.build_with_skills(
            structured_job,
            requirements,
            jd_normalized_skills,
            jd_esco_results,
        )

        matching = self._skill_matcher.match(
            resume_profile.skills,
            jd_build.skills,
            resume_esco=resume_esco_results,
            job_esco=jd_esco_results,
        )
        requirement_alignments = self._requirement_aligner.align(
            requirements,
            matching.skill_matches,
            resume_profile.skills,
            jd_build.skills,
            structured_resume,
        )
        matching = matching.model_copy(
            update={
                "requirement_alignments": requirement_alignments,
            }
        )

        skill_analysis = self._gap_analyzer.analyze(
            requirements=requirements,
            matching=matching,
            resume_skills=resume_profile.skills,
            job_skills=jd_build.skills,
        )

        scoring = self._scoring_analyzer.score(
            job_profile=jd_build.profile,
            requirements=requirements,
            matching=matching,
            resume_skills=resume_profile.skills,
            job_skills=jd_build.skills,
        )

        xai = self._xai_analyzer.explain(
            scoring=scoring,
            skill_analysis=skill_analysis,
            matching=matching,
            requirements=requirements,
            resume_skills=resume_profile.skills,
            job_skills=jd_build.skills,
        )

        recommendations = []
        if request.options.include_recommendations:
            recommendations = self._recommendation_intelligence.generate(
                resume_profile=resume_profile,
                skill_analysis=skill_analysis,
                career_intelligence=career_intelligence,
                job_profile=jd_build.profile,
                matching=matching,
                scoring=scoring,
                xai=xai,
                requirements=requirements,
            )
            recommendations = self._enhance_recommendations(recommendations)

        processing_time_ms = max(
            0,
            round((perf_counter() - started) * 1000),
        )

        analysis_id = str(uuid4())
        result = AnalysisResult(
            analysis_id=analysis_id,
            analysis_mode=AnalysisMode.RESUME_JD,
            status=AnalysisStatus.COMPLETED,
            input=AnalysisInput(
                resume_document_id=resume_document.document_id,
                job_description_document_id=job_document.document_id,
            ),
            resume_profile=resume_profile,
            resume_quality=resume_quality,
            ats_intelligence=ats_intelligence,
            job_profile=jd_build.profile,
            language_quality=language_quality,
            matching=matching,
            skill_analysis=skill_analysis,
            scoring=scoring,
            xai=xai,
            career_intelligence=career_intelligence,
            recommendations=recommendations,
            metadata=AnalysisMetadata(
                engine_versions={
                    "orchestrator": self.ENGINE_VERSION,
                    "profile_builder": self._profile_builder.BUILDER_VERSION,
                    "jd_profile_builder": self._jd_profile_builder.BUILDER_VERSION,
                    "resume_quality": self._quality_analyzer.ENGINE_VERSION,
                    "ats_intelligence": self._ats_analyzer.ENGINE_VERSION,
                    "language_quality": self._language_quality_analyzer.ENGINE_VERSION,
                    "resume_improvement_prompt": self._resume_improvement_prompt_generator.ENGINE_VERSION,
                    "skill_matcher": self._skill_matcher.ENGINE_VERSION,
                    "requirement_aligner": self._requirement_aligner.ENGINE_VERSION,
                    "gap_analyzer": self._gap_analyzer.ENGINE_VERSION,
                    "scoring_analyzer": self._scoring_analyzer.ENGINE_VERSION,
                    "xai_analyzer": self._xai_analyzer.ENGINE_VERSION,
                    **(
                        {
                            "career_intelligence": CAREER_INTELLIGENCE_ENGINE_VERSION,
                        }
                        if career_intelligence is not None
                        else {}
                    ),
                    **(
                        {
                            "recommendation_intelligence": (
                                RECOMMENDATION_INTELLIGENCE_ENGINE_VERSION
                            ),
                        }
                        if request.options.include_recommendations
                        else {}
                    ),
                    **(
                        {
                            "recommendation_llm_enhancer": (
                                self._recommendation_llm_enhancer.ENGINE_VERSION
                            ),
                        }
                        if (
                            request.options.include_recommendations
                            and self._recommendation_llm_enhancer is not None
                        )
                        else {}
                    ),
                },
                processing_time_ms=processing_time_ms,
                warnings=(
                    *resume_quality.warnings,
                    *ats_intelligence.warnings,
                    *language_quality.warnings,
                ),
                extra={
                    "source": (
                        request.client_metadata.source
                        if request.client_metadata
                        else None
                    ),
                    "session_id": (
                        request.client_metadata.session_id
                        if request.client_metadata
                        else None
                    ),
                    "job_requirement_count": len(requirements),
                    "job_skill_count": len(jd_build.skills),
                },
            ),
        )

        result = result.model_copy(
            update={
                "resume_improvement_prompt": (
                    self._resume_improvement_prompt_generator.generate(result)
                )
            }
        )
        self._analyses.set(
            analysis_id,
            result,
            browser_id=getattr(request, "browser_id", None),
        )
        return result

    def get_analysis(
        self,
        analysis_id: str,
        browser_id: str | None = None,
    ) -> AnalysisResult | None:
        """Retrieve an analysis result, enforcing browser ownership."""
        return self._analyses.get(analysis_id, browser_id=browser_id)

    def delete_analysis(
        self,
        analysis_id: str,
        browser_id: str | None = None,
    ) -> bool:
        """Delete an analysis result, enforcing browser ownership."""
        return (
            self._analyses.pop(
                analysis_id,
                browser_id=browser_id,
                default=None,
            )
            is not None
        )
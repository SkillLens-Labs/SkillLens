"""SkillLens V2 certification and course catalog.

A deterministic, dependency-free catalog mapping canonical skills to
concrete training resources (certifications and courses). Consumed by the
recommendation intelligence layer to turn skill gaps into actionable
next steps. Catalog entries are data, not analysis: they never influence
matching, scoring, or XAI.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class TrainingResource:
    """One concrete certification or course recommendation."""

    resource_kind: str  # "certification" | "course"
    name: str
    provider: str
    level: str          # "beginner" | "intermediate" | "advanced"
    skills: tuple[str, ...]
    url: str | None = None


CATALOG: tuple[TrainingResource, ...] = (
    # Cloud
    TrainingResource("certification", "AWS Certified Cloud Practitioner",
                     "Amazon Web Services", "beginner", ("aws",),
                     "https://aws.amazon.com/certification/"),
    TrainingResource("certification", "AWS Certified Solutions Architect - Associate",
                     "Amazon Web Services", "intermediate", ("aws",),
                     "https://aws.amazon.com/certification/"),
    TrainingResource("certification", "Microsoft Certified: Azure Fundamentals (AZ-900)",
                     "Microsoft", "beginner", ("azure",),
                     "https://learn.microsoft.com/certifications/"),
    TrainingResource("certification", "Microsoft Certified: Azure Administrator Associate",
                     "Microsoft", "intermediate", ("azure",),
                     "https://learn.microsoft.com/certifications/"),
    TrainingResource("certification", "Google Cloud Digital Leader",
                     "Google Cloud", "beginner", ("gcp",),
                     "https://cloud.google.com/learn/certification"),
    TrainingResource("certification", "Google Cloud Associate Cloud Engineer",
                     "Google Cloud", "intermediate", ("gcp",),
                     "https://cloud.google.com/learn/certification"),
    # DevOps & infrastructure
    TrainingResource("course", "Docker: Get Started (official)",
                     "Docker Inc.", "beginner", ("docker",),
                     "https://docs.docker.com/get-started/"),
    TrainingResource("certification", "Certified Kubernetes Application Developer (CKAD)",
                     "CNCF", "advanced", ("kubernetes",),
                     "https://www.cncf.io/training/certification/ckad/"),
    TrainingResource("certification", "HashiCorp Certified: Terraform Associate",
                     "HashiCorp", "intermediate", ("terraform",),
                     "https://developer.hashicorp.com/certifications"),
    TrainingResource("course", "GitHub Actions: Continuous Integration paths",
                     "GitHub Skills", "beginner", ("ci/cd", "git", "github"),
                     "https://skills.github.com/"),
    TrainingResource("certification", "LPI Linux Essentials",
                     "Linux Professional Institute", "beginner", ("linux",),
                     "https://www.lpi.org/our-certifications/lpic-1-overview"),
    # Programming & CS fundamentals
    TrainingResource("course", "Python for Everybody Specialization",
                     "Coursera / University of Michigan", "beginner", ("python",)),
    TrainingResource("certification", "PCEP - Certified Entry-Level Python Programmer",
                     "Python Institute", "beginner", ("python",),
                     "https://pythoninstitute.org/certification"),
    TrainingResource("course", "Data Structures and Algorithms Specialization",
                     "Coursera / UC San Diego", "intermediate",
                     ("data structures", "algorithms")),
    TrainingResource("course", "The System Design Primer (open source)",
                     "GitHub (donnemartin)", "intermediate", ("system design",),
                     "https://github.com/donnemartin/system-design-primer"),
    # Data & ML
    TrainingResource("course", "SQL for Data Science",
                     "Coursera / UC Davis", "beginner", ("sql",)),
    TrainingResource("course", "PostgreSQL Official Tutorial",
                     "PostgreSQL Global Development Group", "beginner",
                     ("postgresql",), "https://www.postgresql.org/docs/"),
    TrainingResource("course", "MongoDB University: Introduction to MongoDB",
                     "MongoDB", "beginner", ("mongodb",),
                     "https://learn.mongodb.com/"),
    TrainingResource("course", "Machine Learning Specialization",
                     "Coursera / DeepLearning.AI", "beginner",
                     ("machine learning", "statistics")),
    TrainingResource("course", "Deep Learning Specialization",
                     "Coursera / DeepLearning.AI", "intermediate",
                     ("deep learning", "pytorch", "tensorflow")),
    TrainingResource("course", "Natural Language Processing Specialization",
                     "Coursera / DeepLearning.AI", "intermediate",
                     ("natural language processing", "llm")),
    TrainingResource("course", "Generative AI with Large Language Models",
                     "Coursera / DeepLearning.AI + AWS", "intermediate",
                     ("llm", "artificial intelligence", "prompt engineering")),
    TrainingResource("course", "LangChain for LLM Application Development",
                     "DeepLearning.AI", "intermediate", ("langchain", "llm")),
    TrainingResource("course", "Google Data Analytics Professional Certificate",
                     "Coursera / Google", "beginner",
                     ("data analysis", "data visualization", "excel",
                      "data science")),
    TrainingResource("course", "Data Visualization with Python / Dashboards",
                     "Coursera / IBM", "beginner", ("data visualization",)),
    TrainingResource("course", "Statistics with Python",
                     "Coursera / University of Michigan", "beginner",
                     ("statistics",)),
    TrainingResource("certification", "Microsoft Certified: Power BI Data Analyst (PL-300)",
                     "Microsoft", "intermediate", ("power bi",),
                     "https://learn.microsoft.com/certifications/"),
    TrainingResource("certification", "Tableau Desktop Specialist",
                     "Tableau", "beginner", ("tableau",),
                     "https://www.tableau.com/learn/certification"),
    TrainingResource("course", "Excel Skills for Business Specialization",
                     "Coursera / Macquarie University", "beginner", ("excel",)),
    TrainingResource("course", "IBM Data Engineering Professional Certificate",
                     "Coursera / IBM", "beginner",
                     ("data engineering", "etl", "spark")),
    TrainingResource("certification", "SnowPro Core Certification",
                     "Snowflake", "intermediate", ("snowflake",),
                     "https://learn.snowflake.com/"),
    # Security, business, soft skills
    TrainingResource("certification", "Google Cybersecurity Professional Certificate",
                     "Coursera / Google", "beginner", ("cybersecurity",)),
    TrainingResource("certification", "CompTIA Security+",
                     "CompTIA", "beginner", ("cybersecurity",),
                     "https://www.comptia.org/certifications/security"),
    TrainingResource("course", "Google Digital Marketing & E-commerce Certificate",
                     "Coursera / Google", "beginner",
                     ("digital marketing", "e-commerce", "seo")),
    TrainingResource("certification", "SEO Certification Course",
                     "HubSpot Academy", "beginner", ("seo",),
                     "https://academy.hubspot.com/"),
    TrainingResource("course", "Google Project Management Professional Certificate",
                     "Coursera / Google", "beginner",
                     ("project management", "agile")),
    TrainingResource("certification", "Professional Scrum Master I (PSM I)",
                     "Scrum.org", "intermediate", ("agile",),
                     "https://www.scrum.org/"),
    TrainingResource("course", "Digital Product Management Specialization",
                     "Coursera / University of Virginia", "intermediate",
                     ("product management",)),
    TrainingResource("course", "Improving Communication Skills",
                     "Coursera / Wharton", "beginner", ("communication",)),
)


class CertificationRecommender:
    """Deterministic lookup of catalog resources for canonical skills."""

    def __init__(
        self,
        catalog: tuple[TrainingResource, ...] = CATALOG,
    ) -> None:
        self._catalog = catalog
        self._by_skill: dict[str, list[TrainingResource]] = {}
        for resource in catalog:
            for skill in resource.skills:
                self._by_skill.setdefault(skill, []).append(resource)

    def resources_for_skill(
        self,
        canonical_skill: str,
    ) -> tuple[TrainingResource, ...]:
        """Return catalog resources for one canonical skill name."""
        return tuple(self._by_skill.get(canonical_skill, ()))

    def resources_for_canonical_or_raw(
        self,
        skill_name: str,
    ) -> tuple[TrainingResource, ...]:
        """Resolve raw or canonical text through the taxonomy, then look up."""
        from backend.app.analysis.skill_taxonomy import Taxonomy

        canonical = Taxonomy.resolve(skill_name)
        if canonical is None:
            return ()
        return self.resources_for_skill(canonical)

from typing import Any

from pydantic import BaseModel, Field


class AnalysisOptions(BaseModel):
    """Optional controls for an analysis request."""

    include_career_intelligence: bool = True
    include_recommendations: bool = True
    include_xai: bool = True


class ClientMetadata(BaseModel):
    """Optional metadata supplied by the client."""

    source: str | None = None
    session_id: str | None = None
    extra: dict[str, Any] = Field(default_factory=dict)


class ResumeDocumentInput(BaseModel):
    """Raw resume document supplied to the analysis orchestrator."""
    filename: str
    content: bytes
    content_type: str | None = None


class JobDescriptionDocumentInput(BaseModel):
    """Raw job-description document supplied to the analysis orchestrator."""
    filename: str
    content: bytes
    content_type: str | None = None


class ResumeAnalysisRequest(BaseModel):
    """Contract for a resume-only analysis request."""

    options: AnalysisOptions = Field(default_factory=AnalysisOptions)
    client_metadata: ClientMetadata | None = None
    # Opaque browser identifier generated client-side. Persisted with the
    # analysis and enforced on read/delete for history isolation.
    browser_id: str | None = None


class ResumeJDAnalysisRequest(BaseModel):
    """Contract for a resume + job-description analysis request."""

    options: AnalysisOptions = Field(default_factory=AnalysisOptions)
    client_metadata: ClientMetadata | None = None
    browser_id: str | None = None

from enum import Enum
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class RoleLens(str, Enum):
    OWNER = "OWNER"
    RAW_SUPPLIER = "RAW_SUPPLIER"
    FURNACE_OP = "FURNACE_OP"
    ASSEMBLY_LEAD = "ASSEMBLY_LEAD"


class EvidenceCitation(BaseModel):
    sourceSystem: Literal["ERP_RAW", "MES_FURNACE", "MES_ASSEMBLY"]
    documentId: str
    lineOrRow: int
    rawExcerpt: str
    deltaFromBaseline: float


class RankedRootCause(BaseModel):
    causeId: str
    stage: str
    confidenceScore: float = Field(ge=0.0, le=1.0)
    summaryEn: str
    summaryHi: str
    summaryTa: str
    citations: list[EvidenceCitation]
    estimatedSavingsInr: float
    estimatedHoursSaved: float
    co2AvoidedKg: float


class LineageNode(BaseModel):
    id: str
    stage: str
    label: str
    status: str
    metrics: dict[str, Any]


class LineageEdge(BaseModel):
    from_: str = Field(alias="from")
    to: str
    anomalous: bool

    model_config = ConfigDict(populate_by_name=True)


class BatchLineagePayload(BaseModel):
    batchId: str
    status: str
    activeLens: RoleLens
    breakGlassActive: bool
    breakGlassExpiresAt: str | None
    lineageNodes: list[LineageNode]
    lineageEdges: list[LineageEdge]
    rankedCauses: list[RankedRootCause]
    totalSavingsInr: float
    totalHoursSaved: float
    totalCo2AvoidedKg: float


class BreakGlassRequest(BaseModel):
    role: RoleLens
    justificationCode: Literal["ACTIVE_LINE_STOPPAGE", "SAFETY_RISK", "QUALITY_AUDIT"]
    note: str = Field(min_length=8, max_length=500)


class RevokeRequest(BaseModel):
    role: RoleLens


class QuarantineSubmit(BaseModel):
    sourceSystem: Literal["ERP_RAW", "MES_FURNACE", "MES_ASSEMBLY"]
    documentId: str = Field(min_length=2, max_length=100)
    batchId: str = Field(min_length=2, max_length=100)
    record: dict[str, Any]


class QuarantineItem(BaseModel):
    id: int
    sourceSystem: str
    documentId: str
    batchId: str
    record: dict[str, Any]
    status: str
    submittedAt: str

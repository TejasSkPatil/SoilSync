from typing import List, Literal, Optional
from pydantic import BaseModel, Field, model_validator


class BoundingBox(BaseModel):
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)
    width: float = Field(..., gt=0.0, le=1.0)
    height: float = Field(..., gt=0.0, le=1.0)

    @model_validator(mode="after")
    def validate_bounds(self) -> "BoundingBox":
        if self.x + self.width > 1.0001:
            raise ValueError("x + width must not exceed 1.0")
        if self.y + self.height > 1.0001:
            raise ValueError("y + height must not exceed 1.0")
        return self


class TextBlock(BaseModel):
    id: str
    text: str
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    boundingBox: Optional[BoundingBox] = None
    sourceMethod: Literal["native_pdf", "ocr"] = "native_pdf"


class TableCell(BaseModel):
    id: str
    rowIndex: int = Field(..., ge=1)
    columnIndex: int = Field(..., ge=1)
    text: str
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    boundingBox: Optional[BoundingBox] = None
    rowSpan: int = Field(default=1, ge=1)
    colSpan: int = Field(default=1, ge=1)


class ExtractedTable(BaseModel):
    id: str
    rowCount: int = Field(..., ge=0)
    columnCount: int = Field(..., ge=0)
    headers: List[str] = Field(default_factory=list)
    cells: List[TableCell] = Field(default_factory=list)
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    warnings: List[str] = Field(default_factory=list)


class OcrPageResult(BaseModel):
    pageNumber: int = Field(..., ge=1)
    processingMethod: Literal["native_pdf", "ocr", "mixed", "unreadable"]
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    rotation: float = Field(default=0, ge=0, lt=360)
    textBlocks: List[TextBlock] = Field(default_factory=list)
    tables: List[ExtractedTable] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class ProcessingMetadata(BaseModel):
    durationMs: int = Field(..., ge=0)
    ocrPages: int = Field(..., ge=0)
    nativePages: int = Field(..., ge=0)
    mixedPages: int = Field(default=0, ge=0)
    unreadablePages: int = Field(default=0, ge=0)
    engine: str
    language: str


class OcrDocumentResponse(BaseModel):
    schemaVersion: str = "1.0"
    documentType: Literal["digital_pdf", "scanned_pdf", "mixed_pdf", "image", "unreadable"]
    pageCount: int = Field(..., ge=1)
    status: Literal["success", "partial", "unreadable"]
    pages: List[OcrPageResult]
    warnings: List[str] = Field(default_factory=list)
    processingMetadata: ProcessingMetadata

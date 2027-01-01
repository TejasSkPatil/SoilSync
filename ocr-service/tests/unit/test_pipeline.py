from pathlib import Path
import numpy as np
import pytest
from fastapi.testclient import TestClient
from app.core.exceptions import OcrServiceError
from app.engines.ocr_engine import OcrEngine, OcrEngineResult, OcrRawLine
from app.main import app, processor
from app.services.document_classifier import classify_pdf_page
from app.services.document_processor import DocumentProcessor
from app.utils.coordinates import normalize_bbox, polygon_to_bbox
from app.utils.file_validation import validate_upload_bytes
from tests.fixtures.generate_fixtures import generate_all

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class MockOcrEngine(OcrEngine):
    def is_ready(self) -> bool:
        return True

    def initialize(self, language: str = "en") -> None:
        return None

    def recognize(self, image: np.ndarray, language: str = "en") -> OcrEngineResult:
        return OcrEngineResult(
            lines=[
                OcrRawLine(
                    text="Available Nitrogen",
                    confidence=0.97,
                    polygon=[[50, 100], [300, 100], [300, 130], [50, 130]],
                ),
                OcrRawLine(
                    text="245 kg/ha",
                    confidence=0.95,
                    polygon=[[360, 100], [520, 100], [520, 130], [360, 130]],
                ),
                OcrRawLine(
                    text="Phosphorus (P2O5)",
                    confidence=0.94,
                    polygon=[[50, 160], [300, 160], [300, 190], [50, 190]],
                ),
                OcrRawLine(
                    text="18.5 kg/ha",
                    confidence=0.93,
                    polygon=[[360, 160], [520, 160], [520, 190], [360, 190]],
                ),
            ],
            warnings=[],
            engine_name="mock-ocr",
            language=language,
        )


@pytest.fixture(scope="session", autouse=True)
def setup_fixtures():
    generate_all(FIXTURES_DIR)


def test_coordinate_normalization_and_bounds():
    bbox = normalize_bbox(50, 100, 250, 200, page_width=500, page_height=1000)
    assert bbox is not None
    assert bbox.x == pytest.approx(0.1)
    assert bbox.y == pytest.approx(0.1)
    assert bbox.width == pytest.approx(0.4)
    assert bbox.height == pytest.approx(0.1)

    poly_bbox = polygon_to_bbox([[0, 0], [100, 0], [100, 50], [0, 50]], 1000, 500)
    assert poly_bbox is not None
    assert poly_bbox.x + poly_bbox.width <= 1.0
    assert poly_bbox.y + poly_bbox.height <= 1.0


def test_page_classifier():
    assert classify_pdf_page(150, 0.95, 0) == "digital"
    assert classify_pdf_page(150, 0.95, 2) == "mixed"
    assert classify_pdf_page(5, 0.5, 1) == "scanned"
    assert classify_pdf_page(0, 0.0, 0) == "unreadable"


def test_file_validation_rejects_corrupted_and_unsupported():
    with pytest.raises(OcrServiceError) as exc_info:
        validate_upload_bytes((FIXTURES_DIR / "15-unsupported-document.txt").read_bytes())
    assert exc_info.value.code == "UNSUPPORTED_FORMAT"

    with pytest.raises(OcrServiceError) as exc_corrupt:
        validate_upload_bytes((FIXTURES_DIR / "14-corrupted-document.pdf").read_bytes())
    assert exc_corrupt.value.code == "CORRUPTED_DOCUMENT"


def test_digital_pdf_native_extraction_preserves_tables_and_coordinates():
    proc = DocumentProcessor(ocr_engine=MockOcrEngine())
    pdf_bytes = (FIXTURES_DIR / "01-digital-soil-report.pdf").read_bytes()
    res = proc.process_document(pdf_bytes)

    assert res.documentType == "digital_pdf"
    assert res.status == "success"
    assert res.processingMetadata.nativePages == 1
    assert res.processingMetadata.ocrPages == 0
    assert len(res.pages[0].tables) >= 1
    assert res.pages[0].tables[0].id == "page-1-table-001"
    # Confidence remains null for native PDF extraction
    assert res.pages[0].textBlocks[0].confidence is None
    assert any("245" in c.text for c in res.pages[0].tables[0].cells)


def test_scanned_pdf_and_image_use_ocr_and_group_tables():
    proc = DocumentProcessor(ocr_engine=MockOcrEngine())
    scanned_bytes = (FIXTURES_DIR / "02-scanned-soil-report.pdf").read_bytes()
    res = proc.process_document(scanned_bytes)

    assert res.documentType == "scanned_pdf"
    assert res.processingMetadata.ocrPages == 1
    assert len(res.pages[0].textBlocks) == 4
    assert len(res.pages[0].tables) == 1
    assert res.pages[0].tables[0].rowCount == 2


def test_fastapi_endpoints_and_error_responses(monkeypatch):
    monkeypatch.setattr(processor, "ocr_engine", MockOcrEngine())
    client = TestClient(app)

    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    r = client.get("/ready")
    assert r.status_code == 200

    pdf_bytes = (FIXTURES_DIR / "09-multiple-samples.pdf").read_bytes()
    resp = client.post(
        "/api/v1/documents/extract",
        files={"file": ("multi.pdf", pdf_bytes, "application/pdf")},
        data={"language": "en"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["documentType"] == "digital_pdf"
    assert any("Sample A" in c["text"] for c in body["pages"][0]["tables"][0]["cells"])

    bad = client.post(
        "/api/v1/documents/extract",
        files={"file": ("bad.txt", b"hello", "text/plain")},
    )
    assert bad.status_code == 415
    assert bad.json()["error"]["code"] == "UNSUPPORTED_FORMAT"

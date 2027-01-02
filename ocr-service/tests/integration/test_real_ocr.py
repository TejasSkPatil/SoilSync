from pathlib import Path
from app.engines.paddleocr_engine import PaddleOcrEngine
from app.services.document_processor import DocumentProcessor
from tests.fixtures.generate_fixtures import generate_all

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


def test_real_paddleocr_extracts_english_soil_report_png():
    generate_all(FIXTURES_DIR)
    engine = PaddleOcrEngine()
    proc = DocumentProcessor(ocr_engine=engine)

    png_bytes = (FIXTURES_DIR / "04-english-soil-report.png").read_bytes()
    res = proc.process_document(png_bytes, language="en")

    assert res.documentType == "image"
    assert res.status == "success"
    assert res.processingMetadata.ocrPages == 1
    combined_text = " ".join(b.text for b in res.pages[0].textBlocks)
    assert "Nitrogen" in combined_text or "245" in combined_text
    assert res.pages[0].textBlocks[0].boundingBox is not None

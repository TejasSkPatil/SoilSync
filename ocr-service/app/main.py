import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.exceptions import OcrServiceError
from app.engines.paddleocr_engine import PaddleOcrEngine
from app.schemas.document import OcrDocumentResponse
from app.services.document_processor import DocumentProcessor
from app.utils.file_validation import sanitize_filename

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("soilsync.ocr")

ocr_engine = PaddleOcrEngine()
processor = DocumentProcessor(ocr_engine=ocr_engine)
concurrency_semaphore = asyncio.Semaphore(settings.max_concurrent_requests)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.auto_init_model:
        try:
            ocr_engine.initialize(settings.default_language)
        except OcrServiceError as exc:
            logger.warning("Lazy OCR fallback active; startup init failed: %s", exc.code)
    yield


app = FastAPI(
    title="SoilSync OCR Service",
    version="1.0.0",
    description="Open-source PDF and OCR document extraction service for SoilSync.",
    lifespan=lifespan,
)


@app.exception_handler(OcrServiceError)
async def ocr_error_handler(_request: Request, exc: OcrServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": exc.code,
                "message": exc.message,
            },
        },
    )


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "soilsync-ocr",
        "device": settings.device,
        "maxPages": settings.max_pages,
        "maxFileSizeMb": settings.max_file_size_mb,
    }


@app.get("/ready")
async def ready():
    return {
        "status": "ready",
        "service": "soilsync-ocr",
        "modelInitialized": ocr_engine.is_ready(),
        "defaultLanguage": settings.default_language,
    }


@app.post("/api/v1/documents/extract", response_model=OcrDocumentResponse)
async def extract_document(
    request: Request,
    file: UploadFile = File(...),
    language: str = Form(default=settings.default_language),
):
    request_id = request.headers.get("x-request-id", "ocr-req")
    safe_name = sanitize_filename(file.filename)
    raw_bytes = await file.read()

    try:
        async with concurrency_semaphore:
            result = await asyncio.wait_for(
                asyncio.to_thread(processor.process_document, raw_bytes, language),
                timeout=settings.timeout_seconds,
            )
    except asyncio.TimeoutError as exc:
        logger.error("OCR extraction timeout requestId=%s file=%s", request_id, safe_name)
        raise OcrServiceError(
            "Document processing timed out.",
            status_code=504,
            code="EXTRACTION_TIMEOUT",
        ) from exc

    logger.info(
        "OCR processed requestId=%s docType=%s pages=%d status=%s durationMs=%d",
        request_id,
        result.documentType,
        result.pageCount,
        result.status,
        result.processingMetadata.durationMs,
    )
    return result

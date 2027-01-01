import io
import re
from pathlib import Path
from typing import Literal, Tuple
from PIL import Image, UnidentifiedImageError
import pypdfium2 as pdfium
from app.core.config import settings
from app.core.exceptions import OcrServiceError

DetectedFormat = Literal["pdf", "jpeg", "png"]

PDF_MAGIC = b"%PDF-"
JPEG_MAGIC = b"\xff\xd8\xff"
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def sanitize_filename(filename: str | None) -> str:
    if not filename:
        return "document"
    name = Path(filename).name
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", name).strip("._")
    return (cleaned or "document")[:80]


def detect_file_format(data: bytes) -> DetectedFormat:
    if data.startswith(PDF_MAGIC):
        return "pdf"
    if data.startswith(JPEG_MAGIC):
        return "jpeg"
    if data.startswith(PNG_MAGIC):
        return "png"
    raise OcrServiceError(
        "Unsupported file signature. Only PDF, JPEG, and PNG documents are accepted.",
        status_code=415,
        code="UNSUPPORTED_FORMAT",
    )


def validate_upload_bytes(data: bytes) -> Tuple[DetectedFormat, int]:
    if not data:
        raise OcrServiceError("Uploaded file is empty.", status_code=400, code="INVALID_FILE")

    if len(data) > settings.max_file_size_bytes:
        raise OcrServiceError(
            f"File size exceeds maximum limit of {settings.max_file_size_mb} MB.",
            status_code=413,
            code="RESOURCE_LIMIT_EXCEEDED",
        )

    fmt = detect_file_format(data)

    if fmt == "pdf":
        try:
            pdf = pdfium.PdfDocument(data)
            page_count = len(pdf)
            pdf.close()
        except pdfium.PdfiumError as exc:
            msg = str(exc).lower()
            if "password" in msg or "encrypt" in msg:
                raise OcrServiceError(
                    "Encrypted or password-protected PDFs are not supported.",
                    status_code=422,
                    code="ENCRYPTED_DOCUMENT",
                ) from exc
            raise OcrServiceError(
                "The uploaded PDF appears corrupted or unreadable.",
                status_code=422,
                code="CORRUPTED_DOCUMENT",
            ) from exc

        if page_count <= 0:
            raise OcrServiceError(
                "PDF contains no readable pages.",
                status_code=422,
                code="CORRUPTED_DOCUMENT",
            )
        if page_count > settings.max_pages:
            raise OcrServiceError(
                f"PDF page count ({page_count}) exceeds limit of {settings.max_pages} pages.",
                status_code=413,
                code="RESOURCE_LIMIT_EXCEEDED",
            )
        return fmt, page_count

    # JPEG / PNG validation with decompression bomb guard
    prev_max = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = settings.max_image_pixels
    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            w, h = img.size
            if w <= 0 or h <= 0 or (w * h) > settings.max_image_pixels:
                raise OcrServiceError(
                    "Image dimensions exceed safe pixel limits.",
                    status_code=413,
                    code="RESOURCE_LIMIT_EXCEEDED",
                )
    except OcrServiceError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as exc:
        raise OcrServiceError(
            "Invalid or corrupted image document.",
            status_code=422,
            code="CORRUPTED_DOCUMENT",
        ) from exc
    finally:
        Image.MAX_IMAGE_PIXELS = prev_max

    return fmt, 1

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class OcrSettings:
    host: str = os.getenv("OCR_HOST", "127.0.0.1")
    port: int = int(os.getenv("OCR_PORT", "8001"))
    device: str = os.getenv("OCR_DEVICE", "cpu")
    default_language: str = os.getenv("OCR_DEFAULT_LANGUAGE", "en")
    model_cache_dir: str = os.getenv("OCR_MODEL_CACHE_DIR", "./models")
    max_pages: int = int(os.getenv("OCR_MAX_PAGES", "10"))
    max_file_size_mb: int = int(os.getenv("OCR_MAX_FILE_SIZE_MB", "10"))
    max_image_pixels: int = int(os.getenv("OCR_MAX_IMAGE_PIXELS", "25000000"))
    max_concurrent_requests: int = int(os.getenv("OCR_MAX_CONCURRENT_REQUESTS", "2"))
    timeout_seconds: int = int(os.getenv("OCR_TIMEOUT_SECONDS", "60"))
    render_dpi: int = int(os.getenv("OCR_RENDER_DPI", "200"))
    auto_init_model: bool = os.getenv("OCR_AUTO_INIT_MODEL", "false").lower() == "true"

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024


settings = OcrSettings()

import os
import threading
from typing import Dict, List, Optional
import numpy as np
from app.core.config import settings
from app.core.exceptions import OcrServiceError
from app.engines.ocr_engine import OcrEngine, OcrEngineResult, OcrRawLine


class PaddleOcrEngine(OcrEngine):
    """Thread-safe PaddleOCR 3.x CPU adapter with lazy per-language model reuse."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._instances: Dict[str, object] = {}
        self._init_errors: Dict[str, str] = {}

    @staticmethod
    def _normalize_lang(language: str) -> str:
        lang = (language or "en").lower().strip()
        if lang in ("hi", "hindi", "mr", "marathi", "devanagari"):
            return "hi"
        return "en"

    def is_ready(self) -> bool:
        return len(self._instances) > 0

    def last_error(self, language: str = "en") -> Optional[str]:
        return self._init_errors.get(self._normalize_lang(language))

    def initialize(self, language: str = "en") -> None:
        norm_lang = self._normalize_lang(language)
        if norm_lang in self._instances:
            return

        with self._lock:
            if norm_lang in self._instances:
                return
            try:
                os.environ.setdefault("FLAGS_enable_pir_api", "0")
                os.environ.setdefault("PADDLE_PDX_CACHE_HOME", settings.model_cache_dir)
                from paddleocr import PaddleOCR

                instance = PaddleOCR(
                    lang=norm_lang,
                    ocr_version="PP-OCRv4",
                    use_doc_orientation_classify=False,
                    use_doc_unwarping=False,
                    use_textline_orientation=False,
                )
                self._instances[norm_lang] = instance
                self._init_errors.pop(norm_lang, None)
            except Exception as exc:
                self._init_errors[norm_lang] = str(exc)
                raise OcrServiceError(
                    f"OCR engine initialization failed for language '{norm_lang}': {exc}",
                    status_code=503,
                    code="OCR_ENGINE_UNAVAILABLE",
                ) from exc

    def recognize(self, image: np.ndarray, language: str = "en") -> OcrEngineResult:
        norm_lang = self._normalize_lang(language)
        self.initialize(norm_lang)
        instance = self._instances[norm_lang]

        try:
            raw_results = list(instance.predict(image))
        except Exception as exc:
            raise OcrServiceError(
                f"OCR recognition failed: {exc}",
                status_code=500,
                code="OCR_PROCESSING_ERROR",
            ) from exc

        lines: List[OcrRawLine] = []
        for res in raw_results:
            if isinstance(res, dict) or hasattr(res, "get"):
                payload = res
            elif hasattr(res, "json") and isinstance(res.json, dict):
                payload = res.json.get("res", res.json)
            else:
                continue
            texts = payload.get("rec_texts") or []
            scores = payload.get("rec_scores") or []
            polys = payload.get("rec_polys") or payload.get("dt_polys") or []

            for idx, text in enumerate(texts):
                clean = str(text).strip()
                if not clean:
                    continue
                conf: Optional[float] = None
                if idx < len(scores) and scores[idx] is not None:
                    conf = round(float(scores[idx]), 4)
                poly_pts: List[List[float]] = []
                if idx < len(polys) and polys[idx] is not None:
                    poly_pts = [[float(pt[0]), float(pt[1])] for pt in polys[idx]]
                lines.append(OcrRawLine(text=clean, confidence=conf, polygon=poly_pts))

        return OcrEngineResult(
            lines=lines,
            warnings=[],
            engine_name="paddleocr",
            language=norm_lang,
        )

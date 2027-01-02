"""Benchmark script for SoilSync OCR & document extraction accuracy and latency."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any, Dict, List

os.environ.setdefault("FLAGS_enable_pir_api", "0")

from app.engines.paddleocr_engine import PaddleOcrEngine  # noqa: E402
from app.services.document_processor import DocumentProcessor  # noqa: E402


FIXTURE_DIR = Path(__file__).resolve().parent / "fixtures"

BENCHMARK_CASES: List[Dict[str, Any]] = [
    {
        "file": "01-digital-soil-report.pdf",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62", "Nitrogen", "Phosphorus", "Potassium"],
    },
    {
        "file": "02-scanned-soil-report.pdf",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62", "Nitrogen", "Phosphorus", "Potassium"],
    },
    {
        "file": "04-english-soil-report.png",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62", "Nitrogen", "Phosphorus", "Potassium"],
    },
    {
        "file": "07-rotated-soil-report.png",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62"],
    },
    {
        "file": "08-low-contrast-report.png",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62"],
    },
    {
        "file": "09-multiple-samples.pdf",
        "expected_tokens": ["245", "18.5", "210", "6.8", "180", "14.2", "195", "7.1"],
    },
    {
        "file": "10-multiple-pages.pdf",
        "expected_tokens": ["245", "18.5", "210", "6.8", "0.62"],
    },
]


def run_benchmark() -> Dict[str, Any]:
    engine = PaddleOcrEngine()
    warmup_start = time.perf_counter()
    # Warm up engine on English image so model download/init isn't counted in per-doc latency
    sample_png = (FIXTURE_DIR / "04-english-soil-report.png").read_bytes()
    processor = DocumentProcessor(engine)
    _ = processor.process_document(sample_png, language="en")
    warmup_ms = round((time.perf_counter() - warmup_start) * 1000, 2)

    results: List[Dict[str, Any]] = []
    for case in BENCHMARK_CASES:
        path = FIXTURE_DIR / case["file"]
        data = path.read_bytes()

        t0 = time.perf_counter()
        res = processor.process_document(data, language="en")
        wall_ms = round((time.perf_counter() - t0) * 1000, 2)

        all_text_parts: List[str] = []
        confidences: List[float] = []
        total_blocks = 0
        total_tables = 0
        page_methods: List[str] = []

        for page in res.pages:
            page_methods.append(page.processingMethod)
            total_blocks += len(page.textBlocks)
            total_tables += len(page.tables)
            for block in page.textBlocks:
                all_text_parts.append(block.text)
                if block.confidence is not None:
                    confidences.append(block.confidence)
            for table in page.tables:
                for cell in table.cells:
                    all_text_parts.append(cell.text)

        joined_text = " ".join(all_text_parts)
        matched = [tok for tok in case["expected_tokens"] if tok in joined_text]
        missed = [tok for tok in case["expected_tokens"] if tok not in joined_text]
        token_recall = round(len(matched) / len(case["expected_tokens"]), 4) if case["expected_tokens"] else 1.0
        avg_conf = round(sum(confidences) / len(confidences), 4) if confidences else None

        results.append(
            {
                "file": case["file"],
                "documentType": res.documentType,
                "pageCount": res.pageCount,
                "pageMethods": page_methods,
                "wallMs": wall_ms,
                "reportedDurationMs": res.processingMetadata.durationMs,
                "textBlocks": total_blocks,
                "tables": total_tables,
                "avgOcrConfidence": avg_conf,
                "expectedTokenRecall": token_recall,
                "matchedTokens": matched,
                "missedTokens": missed,
                "warnings": res.warnings,
            }
        )

    payload = {
        "warmupMs": warmup_ms,
        "results": results,
    }
    print(json.dumps(payload, indent=2))
    return payload


if __name__ == "__main__":
    run_benchmark()

# Document Coordinate System

All bounding boxes emitted by `ocr-service` conform to SoilSync's normalized coordinate contract (`contracts/schemas/ocr-document.schema.json` and `contracts/schemas/source-evidence.schema.json`):

- **Coordinate System**: `"normalized"`
- **Origin**: `"top-left"` (`x = 0.0` at left edge, `y = 0.0` at top edge)
- **Value Range**: `x, y in [0.0, 1.0]`, `width, height in (0.0, 1.0]`, with `x + width <= 1.0` and `y + height <= 1.0` (clamped for floating-point safety).

## Source Mapping

1. **Native PDF (`pdfplumber`)**: Word/table coordinates `(x0, top, x1, bottom)` are already top-left relative to `(page.width, page.height)` in points and are divided by page width/height via `normalize_bbox()`.
2. **Image / Scanned PDF (`PaddleOCR`)**: `PaddleOcrEngine` returns 4-point polygons in preprocessed image pixel space. `polygon_to_bbox()` divides by `(scale_x, scale_y)` from `PreprocessResult` to recover original image pixel coordinates, then normalizes against `(original_width, original_height)`.
3. **EXIF Orientation**: Images are normalized via `PIL.ImageOps.exif_transpose()` before preprocessing and OCR so bounding boxes match the upright visual page.

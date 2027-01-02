# Frontend Coordinate Transformation (Phase 12.6)

`frontend/src/app/features/soil-report/utils/coordinate-transform.util.ts` provides pure, unit-tested coordinate transformation functions:

- **Input Contract**: Top-left normalized coordinates `x, y in [0, 1]`, `width, height in (0, 1]`, with `x + width <= 1` and `y + height <= 1`.
- **Validation**: `isValidNormalizedBox()` rejects `NaN`, non-finite, negative, zero-area, or out-of-bounds rectangles so unreliable coordinates are never rendered.
- **Rotation Handling**: `rotateNormalizedBox(box, deltaRotation)` transforms boxes for `90°`, `180°`, and `270°` clockwise rotations using `viewerRotation - evidenceRotation` so previously rotated OCR coordinates are never double-rotated.
- **PDF vs Image**: PDF.js viewports already incorporate `rotation` natively (`applyRotationTransform = false`), whereas CSS-rotated `<img>` elements apply `rotateNormalizedBox()` (`applyRotationTransform = true`).

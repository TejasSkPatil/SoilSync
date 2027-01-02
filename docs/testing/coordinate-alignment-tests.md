# Coordinate Alignment Tests (Phase 12.6)

Unit tests in `frontend/src/app/features/soil-report/utils/coordinate-transform.util.spec.ts` verify:

- Normalized box validation (`x, y, width, height` finite, positive dimensions, within `[0, 1]` bounds)
- Viewport scaling (`{ x: 0.4, y: 0.25, width: 0.2, height: 0.05 }` -> `{ left: 400, top: 200, width: 200, height: 40 }` on `1000x800`)
- Clockwise `90°`, `180°`, and `270°` coordinate transformations
- Double-rotation prevention when `viewerRotation === evidenceRotation`

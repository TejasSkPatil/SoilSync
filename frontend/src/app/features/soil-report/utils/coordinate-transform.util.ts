export interface NormalizedBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function isValidNormalizedBox(box: NormalizedBoundingBox | null | undefined): box is NormalizedBoundingBox {
  if (!box) return false;
  const { x, y, width, height } = box;
  if (![x, y, width, height].every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return false;
  }
  if (x < 0 || y < 0 || width <= 0 || height <= 0) {
    return false;
  }
  if (x + width > 1.0005 || y + height > 1.0005) {
    return false;
  }
  return true;
}

export function normalizeRotationDegrees(deg: number | null | undefined): 0 | 90 | 180 | 270 {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  const normalized = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  if (normalized === 90 || normalized === 180 || normalized === 270) {
    return normalized;
  }
  return 0;
}

export function rotateNormalizedBox(
  box: NormalizedBoundingBox,
  deltaRotationDeg: number,
): NormalizedBoundingBox {
  const rot = normalizeRotationDegrees(deltaRotationDeg);
  switch (rot) {
    case 90:
      return {
        x: Math.max(0, 1 - box.y - box.height),
        y: box.x,
        width: box.height,
        height: box.width,
      };
    case 180:
      return {
        x: Math.max(0, 1 - box.x - box.width),
        y: Math.max(0, 1 - box.y - box.height),
        width: box.width,
        height: box.height,
      };
    case 270:
      return {
        x: box.y,
        y: Math.max(0, 1 - box.x - box.width),
        width: box.height,
        height: box.width,
      };
    default:
      return { ...box };
  }
}

export function transformNormalizedBoxToViewport(
  box: NormalizedBoundingBox | null | undefined,
  viewportWidth: number,
  viewportHeight: number,
  viewerRotationDeg = 0,
  evidenceRotationDeg = 0,
  applyRotationTransform = true,
): ViewportRect | null {
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0 ||
    !isValidNormalizedBox(box)
  ) {
    return null;
  }

  const deltaRot = applyRotationTransform ? viewerRotationDeg - (evidenceRotationDeg || 0) : 0;
  const transformed = rotateNormalizedBox(box, deltaRot);

  return {
    left: Number((transformed.x * viewportWidth).toFixed(2)),
    top: Number((transformed.y * viewportHeight).toFixed(2)),
    width: Number((transformed.width * viewportWidth).toFixed(2)),
    height: Number((transformed.height * viewportHeight).toFixed(2)),
  };
}

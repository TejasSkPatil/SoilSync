import { describe, expect, it } from 'vitest';
import {
  isValidNormalizedBox,
  rotateNormalizedBox,
  transformNormalizedBoxToViewport,
} from './coordinate-transform.util';

describe('Phase 12.6 Coordinate Transformation Engine', () => {
  it('validates normalized bounding boxes and rejects out-of-bounds or non-finite values', () => {
    expect(isValidNormalizedBox({ x: 0.1, y: 0.2, width: 0.3, height: 0.1 })).toBe(true);
    expect(isValidNormalizedBox({ x: -0.1, y: 0.2, width: 0.3, height: 0.1 })).toBe(false);
    expect(isValidNormalizedBox({ x: 0.8, y: 0.2, width: 0.3, height: 0.1 })).toBe(false);
    expect(isValidNormalizedBox({ x: 0.1, y: 0.2, width: 0, height: 0.1 })).toBe(false);
    expect(isValidNormalizedBox({ x: Number.NaN, y: 0.2, width: 0.1, height: 0.1 })).toBe(false);
  });

  it('scales normalized coordinates accurately to viewport dimensions', () => {
    expect(
      transformNormalizedBoxToViewport({ x: 0.4, y: 0.25, width: 0.2, height: 0.05 }, 1000, 800),
    ).toEqual({
      left: 400,
      top: 200,
      width: 200,
      height: 40,
    });
  });

  it('transforms coordinates accurately across 90, 180, and 270 degree rotations', () => {
    const box = { x: 0.1, y: 0.2, width: 0.2, height: 0.1 };
    const rot90 = rotateNormalizedBox(box, 90);
    expect(rot90.x).toBeCloseTo(0.7, 5);
    expect(rot90.y).toBeCloseTo(0.1, 5);
    expect(rot90.width).toBeCloseTo(0.1, 5);
    expect(rot90.height).toBeCloseTo(0.2, 5);

    const rot180 = rotateNormalizedBox(box, 180);
    expect(rot180.x).toBeCloseTo(0.7, 5);
    expect(rot180.y).toBeCloseTo(0.7, 5);

    const rot270 = rotateNormalizedBox(box, 270);
    expect(rot270.x).toBeCloseTo(0.2, 5);
    expect(rot270.y).toBeCloseTo(0.7, 5);
  });

  it('avoids double-applying rotation when viewerRotation matches evidenceRotation', () => {
    const rect = transformNormalizedBoxToViewport(
      { x: 0.1, y: 0.2, width: 0.2, height: 0.1 },
      1000,
      1000,
      90,
      90,
      true,
    );
    expect(rect).toEqual({ left: 100, top: 200, width: 200, height: 100 });
  });
});

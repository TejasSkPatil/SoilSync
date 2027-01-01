from typing import Iterable, Optional, Sequence, Tuple
from app.schemas.document import BoundingBox


def clamp(val: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, val))


def normalize_bbox(
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    page_width: float,
    page_height: float,
) -> Optional[BoundingBox]:
    if page_width <= 0 or page_height <= 0:
        return None
    nx0 = clamp(min(x0, x1) / page_width)
    ny0 = clamp(min(y0, y1) / page_height)
    nx1 = clamp(max(x0, x1) / page_width)
    ny1 = clamp(max(y0, y1) / page_height)

    w = round(nx1 - nx0, 5)
    h = round(ny1 - ny0, 5)
    if w <= 0 or h <= 0:
        return None

    nx0 = round(nx0, 5)
    ny0 = round(ny0, 5)
    if nx0 + w > 1.0:
        w = round(1.0 - nx0, 5)
    if ny0 + h > 1.0:
        h = round(1.0 - ny0, 5)
    if w <= 0 or h <= 0:
        return None

    return BoundingBox(x=nx0, y=ny0, width=w, height=h)


def polygon_to_bbox(
    polygon: Sequence[Sequence[float]],
    page_width: float,
    page_height: float,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> Optional[BoundingBox]:
    if not polygon:
        return None
    xs = [float(pt[0]) / scale_x for pt in polygon]
    ys = [float(pt[1]) / scale_y for pt in polygon]
    return normalize_bbox(min(xs), min(ys), max(xs), max(ys), page_width, page_height)

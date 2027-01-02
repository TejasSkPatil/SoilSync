from dataclasses import dataclass
from typing import Tuple
import cv2
import numpy as np


@dataclass
class PreprocessResult:
    image: np.ndarray
    original_width: int
    original_height: int
    scale_x: float
    scale_y: float
    deskew_angle: float
    contrast_enhanced: bool


def preprocess_image_conditionally(
    bgr_or_rgb: np.ndarray,
    max_side: int = 2400,
) -> PreprocessResult:
    """
    Conditionally preprocesses an image for OCR while preserving thin punctuation
    (decimal points, subscripts) and returning scale metadata for coordinate mapping.
    """
    orig_h, orig_w = bgr_or_rgb.shape[:2]
    img = bgr_or_rgb.copy()

    # Resize down only if oversized; keep aspect ratio
    scale = 1.0
    longest = max(orig_w, orig_h)
    if longest > max_side:
        scale = max_side / float(longest)
        img = cv2.resize(
            img,
            (max(1, int(orig_w * scale)), max(1, int(orig_h * scale))),
            interpolation=cv2.INTER_AREA,
        )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if len(img.shape) == 3 else img

    # Conditional contrast enhancement only if image contrast is low (stddev < 35)
    contrast_enhanced = False
    if float(np.std(gray)) < 35.0:
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        img = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)
        contrast_enhanced = True
    elif len(img.shape) == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)

    return PreprocessResult(
        image=img,
        original_width=orig_w,
        original_height=orig_h,
        scale_x=scale,
        scale_y=scale,
        deskew_angle=0.0,
        contrast_enhanced=contrast_enhanced,
    )

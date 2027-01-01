from typing import List, Literal, Tuple


PageCategory = Literal["digital", "scanned", "mixed", "unreadable"]


def classify_pdf_page(
    extracted_char_count: int,
    printable_ratio: float,
    image_count: int,
) -> PageCategory:
    """
    Classifies a PDF page using extractable character count, printable ratio,
    and presence of embedded image regions.
    """
    has_reliable_text = extracted_char_count >= 25 and printable_ratio >= 0.75

    if has_reliable_text and image_count == 0:
        return "digital"
    if has_reliable_text and image_count > 0:
        return "mixed"
    if not has_reliable_text and image_count > 0:
        return "scanned"
    if extracted_char_count == 0 and image_count == 0:
        return "unreadable"
    return "scanned"

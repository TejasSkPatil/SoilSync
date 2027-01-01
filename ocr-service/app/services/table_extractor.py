from typing import List
from app.schemas.document import ExtractedTable, TableCell, TextBlock


def group_blocks_into_tables(
    blocks: List[TextBlock],
    page_number: int,
    start_table_index: int = 1,
) -> List[ExtractedTable]:
    """
    Groups OCR text blocks with bounding boxes into a structured table when
    multiple aligned rows (>= 2 columns) are detected. Never fabricates missing cells.
    """
    boxed = [b for b in blocks if b.boundingBox is not None and b.text.strip()]
    if len(boxed) < 4:
        return []

    # Sort top-to-bottom, then left-to-right
    sorted_blocks = sorted(
        boxed,
        key=lambda b: (b.boundingBox.y + b.boundingBox.height / 2.0, b.boundingBox.x),
    )

    rows: List[List[TextBlock]] = []
    for block in sorted_blocks:
        mid_y = block.boundingBox.y + block.boundingBox.height / 2.0
        placed = False
        for row in rows:
            ref_y = row[0].boundingBox.y + row[0].boundingBox.height / 2.0
            tol = max(0.015, row[0].boundingBox.height * 0.75)
            if abs(mid_y - ref_y) <= tol:
                row.append(block)
                placed = True
                break
        if not placed:
            rows.append([block])

    multi_col_rows = [sorted(r, key=lambda b: b.boundingBox.x) for r in rows if len(r) >= 2]
    if len(multi_col_rows) < 2:
        return []

    table_id = f"page-{page_number}-table-{start_table_index:03d}"
    cells: List[TableCell] = []
    max_cols = 0

    for r_idx, row in enumerate(multi_col_rows, start=1):
        max_cols = max(max_cols, len(row))
        for c_idx, blk in enumerate(row, start=1):
            cells.append(
                TableCell(
                    id=f"{table_id}-row-{r_idx:03d}-cell-{c_idx:03d}",
                    rowIndex=r_idx,
                    columnIndex=c_idx,
                    text=blk.text,
                    confidence=blk.confidence,
                    boundingBox=blk.boundingBox,
                )
            )

    headers = [blk.text for blk in multi_col_rows[0]]

    return [
        ExtractedTable(
            id=table_id,
            rowCount=len(multi_col_rows),
            columnCount=max_cols,
            headers=headers,
            cells=cells,
            confidence=None,
            warnings=[],
        )
    ]

import { redactPiiText } from './document-privacy.service.js';

const DEFAULT_MAX_CONTEXT_CHARS = 24000;
const DEFAULT_MAX_CHUNKS = 6;

function normalizeTextForMatch(text) {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function prepareOcrDocumentContext(
  ocrDocument,
  { maxContextChars = DEFAULT_MAX_CONTEXT_CHARS, maxChunks = DEFAULT_MAX_CHUNKS } = {},
) {
  const started = performance.now();
  const cellMap = new Map();
  let nextCellNum = 1;
  let nextHeaderNum = 1;
  let redactedPiiCount = 0;

  const allocCellId = () => `c${nextCellNum++}`;
  const allocHeaderId = () => `h${nextHeaderNum++}`;

  const compactPages = [];

  for (const page of ocrDocument.pages || []) {
    const pageNumber = page.pageNumber;
    const seenTableText = new Set();
    const compactTables = [];

    for (const table of page.tables || []) {
      const headerItems = [];
      for (const hText of table.headers || []) {
        const redacted = redactPiiText(hText);
        redactedPiiCount += redacted.redactedCount;
        const shortId = allocHeaderId();
        cellMap.set(shortId, {
          shortId,
          originalCellId: `${table.id}-h-${shortId}`,
          pageNumber,
          originalText: String(hText || ''),
          boundingBox: null,
          rotation: page.rotation ?? 0,
          ocrConfidence: table.confidence ?? null,
          tableId: table.id,
          isHeader: true,
        });
        headerItems.push({ id: shortId, text: redacted.text });
        seenTableText.add(normalizeTextForMatch(hText));
      }

      const rowMap = new Map();
      for (const cell of table.cells || []) {
        const rIdx = cell.rowIndex ?? 1;
        if (!rowMap.has(rIdx)) rowMap.set(rIdx, []);
        const redacted = redactPiiText(cell.text);
        redactedPiiCount += redacted.redactedCount;
        const shortId = allocCellId();
        cellMap.set(shortId, {
          shortId,
          originalCellId: cell.id,
          pageNumber,
          originalText: String(cell.text || ''),
          boundingBox: cell.boundingBox ?? null,
          rotation: page.rotation ?? 0,
          ocrConfidence: cell.confidence ?? null,
          tableId: table.id,
          rowIndex: cell.rowIndex,
          columnIndex: cell.columnIndex,
          headerText: table.headers?.[cell.columnIndex - 1] ?? null,
          isHeader: false,
        });
        rowMap.get(rIdx).push({
          col: cell.columnIndex ?? 1,
          item: { id: shortId, text: redacted.text },
        });
        seenTableText.add(normalizeTextForMatch(cell.text));
      }

      const rows = Array.from(rowMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, items]) => items.sort((a, b) => a.col - b.col).map((entry) => entry.item));

      compactTables.push({
        id: table.id,
        headers: headerItems,
        rows,
      });
    }

    const compactBlocks = [];
    for (const block of page.textBlocks || []) {
      const normalized = normalizeTextForMatch(block.text);
      if (!normalized || seenTableText.has(normalized)) continue;
      const redacted = redactPiiText(block.text);
      redactedPiiCount += redacted.redactedCount;
      const shortId = allocCellId();
      cellMap.set(shortId, {
        shortId,
        originalCellId: block.id,
        pageNumber,
        originalText: String(block.text || ''),
        boundingBox: block.boundingBox ?? null,
        rotation: page.rotation ?? 0,
        ocrConfidence: block.confidence ?? null,
        tableId: null,
        isHeader: false,
      });
      compactBlocks.push({ id: shortId, text: redacted.text });
    }

    compactPages.push({
      page: pageNumber,
      tables: compactTables,
      ...(compactBlocks.length > 0 ? { blocks: compactBlocks } : {}),
    });
  }

  const chunks = chunkCompactPages(compactPages, maxContextChars, maxChunks);
  const truncated = chunks.truncated;

  return {
    cellMap,
    chunks: chunks.items,
    truncated,
    redactedPiiCount,
    pageCount: ocrDocument.pageCount || compactPages.length || 1,
    durationMs: Math.round(performance.now() - started),
  };
}

function chunkCompactPages(compactPages, maxContextChars, maxChunks) {
  const fullPayload = { pages: compactPages };
  if (JSON.stringify(fullPayload).length <= maxContextChars) {
    return { items: [fullPayload], truncated: false };
  }

  const chunks = [];
  let currentPages = [];
  let truncated = false;

  const flush = () => {
    if (currentPages.length > 0) {
      if (chunks.length < maxChunks) {
        chunks.push({ pages: currentPages });
      } else {
        truncated = true;
      }
      currentPages = [];
    }
  };

  for (const page of compactPages) {
    const singlePagePayload = { pages: [page] };
    if (JSON.stringify(singlePagePayload).length <= maxContextChars) {
      const candidate = { pages: [...currentPages, page] };
      if (JSON.stringify(candidate).length > maxContextChars) {
        flush();
      }
      currentPages.push(page);
      continue;
    }

    flush();
    // Split oversized page tables into row slices while repeating table headers
    for (const table of page.tables || []) {
      const rows = table.rows || [];
      let rowSlice = [];
      for (const row of rows) {
        const candidateTable = { id: table.id, headers: table.headers, rows: [...rowSlice, row] };
        const candidatePage = { page: page.page, tables: [candidateTable] };
        if (JSON.stringify({ pages: [candidatePage] }).length > maxContextChars && rowSlice.length > 0) {
          if (chunks.length < maxChunks) {
            chunks.push({ pages: [{ page: page.page, tables: [{ id: table.id, headers: table.headers, rows: rowSlice }] }] });
          } else {
            truncated = true;
          }
          // 1-row overlap for continuation context
          rowSlice = [rowSlice[rowSlice.length - 1], row];
        } else {
          rowSlice.push(row);
        }
      }
      if (rowSlice.length > 0) {
        if (chunks.length < maxChunks) {
          chunks.push({ pages: [{ page: page.page, tables: [{ id: table.id, headers: table.headers, rows: rowSlice }] }] });
        } else {
          truncated = true;
        }
      }
    }

    if (page.blocks?.length) {
      if (chunks.length < maxChunks) {
        chunks.push({ pages: [{ page: page.page, tables: [], blocks: page.blocks }] });
      } else {
        truncated = true;
      }
    }
  }

  flush();
  return { items: chunks, truncated };
}

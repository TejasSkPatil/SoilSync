import { z } from 'zod';

export const ocrBoundingBoxSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().gt(0).max(1),
    height: z.number().gt(0).max(1),
  })
  .refine((b) => b.x + b.width <= 1.0001 && b.y + b.height <= 1.0001, {
    message: 'Bounding box exceeds normalized [0, 1] page bounds.',
  });

export const ocrTextBlockSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  confidence: z.number().min(0).max(1).nullable().optional(),
  boundingBox: ocrBoundingBoxSchema.nullable().optional(),
  sourceMethod: z.enum(['native_pdf', 'ocr']).optional(),
});

export const ocrTableCellSchema = z.object({
  id: z.string().min(1),
  rowIndex: z.number().int().min(1),
  columnIndex: z.number().int().min(1),
  text: z.string(),
  confidence: z.number().min(0).max(1).nullable().optional(),
  boundingBox: ocrBoundingBoxSchema.nullable().optional(),
  rowSpan: z.number().int().min(1).optional(),
  colSpan: z.number().int().min(1).optional(),
});

export const ocrTableSchema = z.object({
  id: z.string().min(1),
  rowCount: z.number().int().min(0),
  columnCount: z.number().int().min(0),
  headers: z.array(z.string()),
  cells: z.array(ocrTableCellSchema),
  confidence: z.number().min(0).max(1).nullable().optional(),
  warnings: z.array(z.string()).optional(),
});

export const ocrPageSchema = z.object({
  pageNumber: z.number().int().min(1),
  processingMethod: z.enum(['native_pdf', 'ocr', 'mixed', 'unreadable']),
  width: z.number().gt(0),
  height: z.number().gt(0),
  rotation: z.number().min(0).lt(360).optional(),
  textBlocks: z.array(ocrTextBlockSchema),
  tables: z.array(ocrTableSchema),
  warnings: z.array(z.string()),
});

export const ocrDocumentResponseSchema = z.object({
  schemaVersion: z.string(),
  documentType: z.enum(['digital_pdf', 'scanned_pdf', 'mixed_pdf', 'image', 'unreadable']),
  pageCount: z.number().int().min(1),
  status: z.enum(['success', 'partial', 'unreadable']),
  pages: z.array(ocrPageSchema).min(1),
  warnings: z.array(z.string()),
  processingMetadata: z.object({
    durationMs: z.number().int().min(0),
    ocrPages: z.number().int().min(0),
    nativePages: z.number().int().min(0),
    mixedPages: z.number().int().min(0).optional(),
    unreadablePages: z.number().int().min(0).optional(),
    engine: z.string(),
    language: z.string(),
  }),
});

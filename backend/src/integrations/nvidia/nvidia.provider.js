import { envConfig, logger } from '../../config/index.js';
import { AppError, ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import { extractDocument } from '../ocr/ocr.service.js';
import { prepareOcrDocumentContext } from '../../modules/soil-report/services/document-context.service.js';
import { createNvidiaChatCompletion } from './nvidia.client.js';
import { buildNvidiaJsonSchemaFormat } from './nvidia.schema.js';
import {
  NVIDIA_SOIL_EXTRACTION_PROMPT_VERSION,
  NVIDIA_SOIL_EXTRACTION_SYSTEM_PROMPT,
  buildNvidiaExtractionUserPrompt,
} from './prompts/soil-extraction.prompt.js';
import { adaptNvidiaExtractionResult } from './adapters/nvidia-extraction.adapter.js';

export function createNvidiaExtractionProvider({
  ocrExtractor = extractDocument,
  chatCompleter = createNvidiaChatCompletion,
} = {}) {
  return {
    name: 'nvidia',
    displayName: 'NVIDIA Nemotron',
    async extract({ document, context = {}, signal }) {
      const ocrStarted = performance.now();
      let ocrDocument = context.ocrDocument;

      if (!ocrDocument) {
        try {
          ocrDocument = await ocrExtractor({
            buffer: document.buffer,
            mimeType: document.mimeType,
            fileName: context.fileName || 'soil-report',
            language: context.language || 'en',
            signal,
          });
        } catch (err) {
          if (signal?.aborted || err?.name === 'AbortError') {
            throw err;
          }
          throw new AppError(
            'Document OCR service is temporarily unavailable.',
            HTTP_STATUS.SERVICE_UNAVAILABLE,
            ERROR_CODES.OCR_SERVICE_UNAVAILABLE,
          );
        }
      }

      const ocrDurationMs = Math.round(performance.now() - ocrStarted);
      const contextData = prepareOcrDocumentContext(ocrDocument);

      const rawChunkOutputs = [];
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let hasUsage = false;
      let nvidiaDurationMs = 0;
      let resolvedModel = envConfig.nvidiaModel;

      for (const chunk of contextData.chunks) {
        signal?.throwIfAborted();
        const completion = await chatCompleter({
          messages: [
            { role: 'system', content: NVIDIA_SOIL_EXTRACTION_SYSTEM_PROMPT },
            { role: 'user', content: buildNvidiaExtractionUserPrompt(chunk) },
          ],
          responseFormat: buildNvidiaJsonSchemaFormat(),
          signal,
        });
        rawChunkOutputs.push(completion.parsedJson);
        nvidiaDurationMs += completion.durationMs || 0;
        if (completion.model) resolvedModel = completion.model;
        if (completion.usage) {
          hasUsage = true;
          totalInputTokens += completion.usage.inputTokens || 0;
          totalOutputTokens += completion.usage.outputTokens || 0;
        }
      }

      const adapted = adaptNvidiaExtractionResult({ rawChunkOutputs, contextData });

      logger.info('NVIDIA document extraction metrics', {
        ocrDurationMs,
        contextPreparationDurationMs: contextData.durationMs,
        nvidiaDurationMs,
        chunksProcessed: contextData.chunks.length,
        redactedPiiCount: contextData.redactedPiiCount,
        rejectedEvidenceCount: adapted.rejectedEvidenceCount,
        tokenUsage: hasUsage ? { inputTokens: totalInputTokens, outputTokens: totalOutputTokens } : null,
      });

      return {
        data: adapted.data,
        metadata: {
          model: resolvedModel,
          promptVersion: NVIDIA_SOIL_EXTRACTION_PROMPT_VERSION,
          schemaVersion: '1.0.0',
        },
        warnings: adapted.warnings,
      };
    },
  };
}

export const nvidiaExtractionProvider = createNvidiaExtractionProvider();

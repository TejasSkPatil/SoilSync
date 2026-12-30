import { envConfig } from '../../../config/index.js';
import { AppError, HTTP_STATUS } from '../../../shared/index.js';
import { REPORT_ERROR_CODES } from '../../reports/report.constants.js';
import { renderSoilAnalysisPdfBuffer } from '../templates/soil-analysis-report/report-template.js';

let activeJobs = 0;
const waitQueue = [];

function acquireSlot() {
  if (activeJobs < envConfig.pdfMaxConcurrentJobs) {
    activeJobs += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    waitQueue.push(resolve);
  });
}

function releaseSlot() {
  const next = waitQueue.shift();
  if (next) {
    next();
  } else {
    activeJobs = Math.max(0, activeJobs - 1);
  }
}

export async function generateSoilReportPdfBuffer(payload) {
  await acquireSlot();
  try {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new AppError(
            'PDF generation timed out. Please try again.',
            HTTP_STATUS.GATEWAY_TIMEOUT,
            REPORT_ERROR_CODES.PDF_GENERATION_FAILED
          )
        );
      }, envConfig.pdfGenerationTimeoutMs);
    });

    const buffer = await Promise.race([
      renderSoilAnalysisPdfBuffer(payload),
      timeoutPromise,
    ]);
    clearTimeout(timer);
    return buffer;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      'Your PDF could not be generated. Please try again.',
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      REPORT_ERROR_CODES.PDF_GENERATION_FAILED
    );
  } finally {
    releaseSlot();
  }
}

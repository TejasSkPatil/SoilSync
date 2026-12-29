import multer from 'multer';
import { envConfig } from '../config/index.js';
import { ERROR_CODES, HTTP_STATUS, sendError } from '../shared/index.js';

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: envConfig.maxUploadSizeBytes,
    files: 1,
  },
});

export function uploadSingleReport(fieldName = 'report') {
  const middleware = upload.single(fieldName);

  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) {
        return next();
      }

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return sendError(res, {
            statusCode: HTTP_STATUS.PAYLOAD_TOO_LARGE,
            code: ERROR_CODES.FILE_TOO_LARGE,
            message: `Your report exceeds the supported ${envConfig.maxUploadSizeMb} MB file size limit. Please choose a smaller file.`,
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return sendError(res, {
            statusCode: HTTP_STATUS.BAD_REQUEST,
            code: ERROR_CODES.BAD_REQUEST,
            message: 'Only one soil report file can be uploaded at a time.',
          });
        }
      }

      return next(err);
    });
  };
}

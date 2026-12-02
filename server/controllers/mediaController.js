import multer from 'multer';
import { getSessionUser } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../middleware/errors.js';
import { MAX_UPLOAD_BYTES } from '../services/mediaService.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 10, parts: 12 },
}).single('file');

function receiveUpload(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Uploads are limited to 10 MB.'));
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
      return next(new ApiError(422, 'VALIDATION_FAILED', 'Exactly one multipart file is required.'));
    }
    return next(new ApiError(400, 'REQUEST_FAILED', 'Malformed multipart upload.'));
  });
}

export function createMediaController(service) {
  return {
    upload: [
      receiveUpload,
      asyncHandler(async (req, res) => {
        const media = await service.storeUpload(
          req.file,
          req.body?.kind,
          req.user.id,
          req.body?.propertyId,
        );
        res.status(201).json({ media });
      }),
    ],

    stream: asyncHandler(async (req, res) => {
      const { stream, mimeType } = await service.streamForUser(getSessionUser(req), req.params.id);
      res.type(mimeType);
      stream.pipe(res);
    }),
  };
}

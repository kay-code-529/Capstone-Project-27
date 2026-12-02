export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = true;
  }
}

export function sendApiError(res, status, code, message, details = null) {
  return res.status(status).json({
    error: { code, message, details: details ?? null },
  });
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function errorHandler(error, req, res, next) {
  let status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 500;
  let code =
    status === 500 && !error.expose
      ? 'INTERNAL_ERROR'
      : error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED');
  let message =
    status === 500 && !error.expose ? 'Unexpected server error' : error.message;

  if (error.type === 'entity.parse.failed') {
    status = 400;
    code = 'REQUEST_FAILED';
    message = 'Malformed JSON request';
  }

  return sendApiError(res, status, code, message, error.details ?? null);
}

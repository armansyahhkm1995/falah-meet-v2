import { AppError } from '../errors/appError.js';
import { sendError } from '../helpers/response.js';

export function notFound(req, res) {
  sendError(req, res, new AppError('NOT_FOUND', 'Resource tidak ditemukan', 404));
}

// eslint-disable-next-line no-unused-vars -- Express mengenali error handler dari 4 parameter
export function errorHandler(error, req, res, next) {
  if (error instanceof AppError) return sendError(req, res, error);
  console.error(JSON.stringify({ level: 'error', requestId: req.requestId, message: error.message, stack: error.stack }));
  sendError(req, res, new AppError('INTERNAL_ERROR', 'Terjadi kesalahan pada server', 500));
}

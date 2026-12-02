export class AppError extends Error {
  constructor(code, message, httpStatus, details) {
    super(message);
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

export const unauthorized = () => new AppError('UNAUTHENTICATED', 'Login diperlukan', 401);
export const validationError = (details) => new AppError('VALIDATION_ERROR', 'Request tidak valid', 422, details);
export const badGateway = (message) => new AppError('UPSTREAM_ERROR', message, 502);

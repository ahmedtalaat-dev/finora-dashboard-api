export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    message: string,
    code = "API_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function badRequest(
  message: string,
  details?: unknown,
  code = "BAD_REQUEST",
): ApiError {
  return new ApiError(400, message, code, details);
}

export function unauthorized(
  message = "Authentication required",
  code = "UNAUTHORIZED",
): ApiError {
  return new ApiError(401, message, code);
}

export function forbidden(
  message = "Access denied",
  code = "FORBIDDEN",
): ApiError {
  return new ApiError(403, message, code);
}

export function notFound(
  message = "Resource not found",
  code = "NOT_FOUND",
): ApiError {
  return new ApiError(404, message, code);
}

export function conflict(message: string, code = "CONFLICT"): ApiError {
  return new ApiError(409, message, code);
}

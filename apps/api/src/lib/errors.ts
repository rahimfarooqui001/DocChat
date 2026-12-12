import { FAILURE_CODES, type FailureCode } from "@docchat/shared";

/** Error that is safe to show to the client. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string = "ERROR"
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (message: string, code = "BAD_REQUEST") => new AppError(400, message, code);
export const unauthorized = (message = "Not authenticated") => new AppError(401, message, "UNAUTHORIZED");
export const forbidden = (message: string, code = "FORBIDDEN") => new AppError(403, message, code);
// Other users' resources are reported as 404, never 403, so IDs cannot be probed
export const notFound = (message = "Not found") => new AppError(404, message, "NOT_FOUND");
export const conflict = (message: string, code = "CONFLICT") => new AppError(409, message, code);
export const payloadTooLarge = (message: string) => new AppError(413, message, "PAYLOAD_TOO_LARGE");
export const tooManyRequests = (message: string) => new AppError(429, message, "RATE_LIMITED");
export const serviceUnavailable = (message: string) => new AppError(503, message, "UNAVAILABLE");

/** Thrown inside the worker when a write is rejected because the lease epoch no longer matches. */
export class LeaseLostError extends Error {
  constructor(runId: string) {
    super(`Lease lost for run ${runId}`);
    this.name = "LeaseLostError";
  }
}

/** Thrown by pipeline stages; carries the machine-readable failure code. */
export class RunFailure extends Error {
  constructor(
    public readonly failureCode: FailureCode,
    public readonly detail?: string
  ) {
    super(FAILURE_CODES[failureCode].message);
    this.name = "RunFailure";
  }

  get retryable(): boolean {
    return FAILURE_CODES[this.failureCode].retryable;
  }
}
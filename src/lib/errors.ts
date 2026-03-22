export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "ENCOUNTER_NOT_FOUND"
  | "CLAIM_NOT_FOUND"
  | "AGENT_NOT_FOUND"
  | "BAD_STATE"
  | "AI_PARSE_ERROR"
  | "AI_ERROR"
  | "DATABASE_ERROR"
  | "PAYMENT_ERROR"
  | "BLOCKCHAIN_ERROR"
  | "FORBIDDEN";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode = 400,
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details !== undefined ? { details: this.details } : {}),
      },
    };
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError;
}

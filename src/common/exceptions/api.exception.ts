import { HttpException } from '@nestjs/common';

export interface ApiErrorBody {
  error: string;
  code?: string;
}

/**
 * Application error that is rendered as `{ error, code? }`.
 * Mirrors the `bad(status, message, code)` helper of the original API.
 */
export class ApiException extends HttpException {
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message, status);
    this.code = code;
  }
}

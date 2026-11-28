import type { ErrorCode } from './errorCodes'

export type ClientFailureCode = 'network_error' | 'timeout' | 'invalid_response'
export type FailureCode = ErrorCode | ClientFailureCode

export class ApiError extends Error {
  readonly code: FailureCode

  constructor(code: FailureCode) {
    super(code)
    this.name = 'ApiError'
    this.code = code
  }
}

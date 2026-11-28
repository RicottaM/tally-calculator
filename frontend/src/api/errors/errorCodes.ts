import type { components } from '@/api/schema/contract'

export type ErrorCode = components['schemas']['ErrorCode']

const contract: Record<ErrorCode, true> = {
  not_found: true,
  method_not_allowed: true,
  unsupported_media_type: true,
  payload_too_large: true,
  malformed_request: true,
  invalid_operand: true,
  invalid_exponent: true,
  division_by_zero: true,
  negative_square_root: true,
  result_out_of_range: true,
  internal_error: true,
}

export function isErrorCode(code: string): code is ErrorCode {
  return Object.hasOwn(contract, code)
}

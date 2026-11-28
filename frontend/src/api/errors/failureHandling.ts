import type { TranslationKey } from '@/i18n/i18n'
import type { FailureCode } from './ApiError'

export type FailureHandling =
  | { channel: 'inline'; messageKey: TranslationKey }
  | { channel: 'toast'; messageKey: TranslationKey }

export const failureHandling = {
  division_by_zero: { channel: 'inline', messageKey: 'errors.division_by_zero' },
  negative_square_root: { channel: 'inline', messageKey: 'errors.negative_square_root' },
  invalid_exponent: { channel: 'inline', messageKey: 'errors.invalid_exponent' },
  result_out_of_range: { channel: 'inline', messageKey: 'errors.result_out_of_range' },
  invalid_operand: { channel: 'inline', messageKey: 'errors.invalid_operand' },
  network_error: { channel: 'toast', messageKey: 'errors.network_error' },
  timeout: { channel: 'toast', messageKey: 'errors.timeout' },
  internal_error: { channel: 'toast', messageKey: 'errors.internal_error' },
  invalid_response: { channel: 'toast', messageKey: 'errors.invalid_response' },
  malformed_request: { channel: 'toast', messageKey: 'errors.malformed_request' },
  unsupported_media_type: {
    channel: 'toast',
    messageKey: 'errors.unsupported_media_type',
  },
  payload_too_large: { channel: 'toast', messageKey: 'errors.payload_too_large' },
  not_found: { channel: 'toast', messageKey: 'errors.not_found' },
  method_not_allowed: {
    channel: 'toast',
    messageKey: 'errors.method_not_allowed',
  },
} satisfies Record<FailureCode, FailureHandling>

export type InlineFailureCode = {
  [Code in FailureCode]: (typeof failureHandling)[Code] extends { channel: 'inline' } ? Code : never
}[FailureCode]

const inlineCodes = new Set<string>(
  Object.entries(failureHandling)
    .filter(([, handling]) => handling.channel === 'inline')
    .map(([code]) => code),
)

export function isInlineFailure(code: string): code is InlineFailureCode {
  return inlineCodes.has(code)
}

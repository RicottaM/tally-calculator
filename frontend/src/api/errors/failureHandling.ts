import type { TranslationKey } from '@/i18n/i18n'
import type { FailureCode } from './ApiError'

export type ToastAction = 'retry' | 'reload'

export type FailureHandling =
  | { channel: 'inline'; messageKey: TranslationKey }
  | { channel: 'toast'; messageKey: TranslationKey; action: ToastAction }

export const failureHandling = {
  division_by_zero: { channel: 'inline', messageKey: 'errors.division_by_zero' },
  negative_square_root: { channel: 'inline', messageKey: 'errors.negative_square_root' },
  invalid_exponent: { channel: 'inline', messageKey: 'errors.invalid_exponent' },
  result_out_of_range: { channel: 'inline', messageKey: 'errors.result_out_of_range' },
  invalid_operand: { channel: 'inline', messageKey: 'errors.invalid_operand' },
  network_error: { channel: 'toast', messageKey: 'errors.network_error', action: 'retry' },
  timeout: { channel: 'toast', messageKey: 'errors.timeout', action: 'retry' },
  internal_error: { channel: 'toast', messageKey: 'errors.internal_error', action: 'retry' },
  invalid_response: { channel: 'toast', messageKey: 'errors.invalid_response', action: 'retry' },
  malformed_request: { channel: 'toast', messageKey: 'errors.malformed_request', action: 'reload' },
  unsupported_media_type: {
    channel: 'toast',
    messageKey: 'errors.unsupported_media_type',
    action: 'reload',
  },
  payload_too_large: { channel: 'toast', messageKey: 'errors.payload_too_large', action: 'reload' },
  not_found: { channel: 'toast', messageKey: 'errors.not_found', action: 'reload' },
  method_not_allowed: {
    channel: 'toast',
    messageKey: 'errors.method_not_allowed',
    action: 'reload',
  },
} satisfies Record<FailureCode, FailureHandling>

export type InlineFailureCode = {
  [Code in FailureCode]: (typeof failureHandling)[Code] extends { channel: 'inline' } ? Code : never
}[FailureCode]

export function isInlineFailure(code: FailureCode): code is InlineFailureCode {
  return failureHandling[code].channel === 'inline'
}

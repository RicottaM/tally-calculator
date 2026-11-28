import { expect, it } from 'vitest'

import { i18n } from '@/i18n/i18n'
import type { FailureCode } from './ApiError'
import { failureHandling } from './failureHandling'

type Channel = 'inline' | 'toast'
type Action = 'retry' | 'reload' | undefined

const cases: [FailureCode, Channel, Action, string][] = [
  ['division_by_zero', 'inline', undefined, "Can't divide by zero"],
  ['negative_square_root', 'inline', undefined, "Can't take the root of a negative number"],
  ['invalid_exponent', 'inline', undefined, 'Exponent must be a whole number, −1000 to 1000'],
  ['result_out_of_range', 'inline', undefined, 'Result is out of range'],
  ['invalid_operand', 'inline', undefined, "That number can't be used"],
  ['network_error', 'toast', 'retry', "Can't reach the calculation service"],
  ['timeout', 'toast', 'retry', 'The calculation service is taking too long'],
  ['internal_error', 'toast', 'retry', 'The calculation service ran into a problem'],
  ['invalid_response', 'toast', 'retry', 'The calculation service sent an unexpected answer'],
  ['malformed_request', 'toast', 'reload', 'The request was not understood. Reload the page'],
  [
    'unsupported_media_type',
    'toast',
    'reload',
    'The request was sent in the wrong format. Reload the page',
  ],
  ['payload_too_large', 'toast', 'reload', 'The request was too large. Reload the page'],
  ['not_found', 'toast', 'reload', 'This operation is not available. Reload the page'],
  ['method_not_allowed', 'toast', 'reload', 'This operation is not allowed. Reload the page'],
]

it.each(cases)('%s is handled through %s with action %s', (code, channel, action, message) => {
  const handling = failureHandling[code]

  expect(handling.channel).toBe(channel)
  expect('action' in handling ? handling.action : undefined).toBe(action)
  expect(i18n.t(handling.messageKey)).toBe(message)
})

it('has exactly one entry per failure, each with its own translation key', () => {
  const codes = cases.map(([code]) => code)
  const keys = Object.values(failureHandling).map((handling) => handling.messageKey)

  expect(Object.keys(failureHandling).sort()).toEqual([...codes].sort())
  expect(new Set(keys).size).toBe(codes.length)
})

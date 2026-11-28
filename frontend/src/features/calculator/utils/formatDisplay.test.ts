import { describe, expect, it } from 'vitest'

import { formatDisplay } from './formatDisplay'

const values: [string, string, string][] = [
  ['zero', '0', '0'],
  ['a result that fits', '32.4975', '32.4975'],
  ['a number still being typed', '0.', '0.'],
  ['twelve digits', '123456789012', '123456789012'],
  ['twelve digits with a point', '12345.6789012', '12345.6789012'],
  ['a negative number, with the typographic minus', '-0.5', '−0.5'],
  ['a long fraction, cut to twelve digits', '0.33333333333333333333', '0.33333333333'],
  ['a long negative fraction', '-1234.11111111111111111111', '−1234.11111111'],
  ['a long fraction after a long whole part', '12345678901.22222', '12345678901.2'],
  ['a tiny result, marked so it does not read as zero', '0.0000000000000001234', '0.00000000000…'],
  ['zeros still being typed, unmarked', '0.000', '0.000'],
  ['more than twelve whole digits, without the decimals', '1234567890123.5', '1234567890123…'],
  ['more than twelve whole digits and nothing dropped', '-1234567890123', '−1234567890123'],
]

describe('formatDisplay', () => {
  it.each(values)('shows %s', (_, value, shown) => {
    expect(formatDisplay(value)).toBe(shown)
  })
})

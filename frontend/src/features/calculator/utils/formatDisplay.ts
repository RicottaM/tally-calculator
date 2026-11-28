import { MAX_DIGITS } from '../consts/limits'

const UP_TO_MAX_DIGITS = new RegExp(`^-?(?:\\d\\.?){1,${String(MAX_DIGITS)}}`)
const SIGNIFICANT_DIGIT = /[1-9]/
const MORE = '…'

export function formatDisplay(value: string) {
  return shorten(value).replace('-', '−')
}

function shorten(value: string) {
  const [whole = '', decimals] = value.split('.')
  if (whole.replace('-', '').length > MAX_DIGITS) {
    return decimals ? `${whole}${MORE}` : whole
  }
  const [fitting = value] = UP_TO_MAX_DIGITS.exec(value) ?? []
  if (fitting.length === value.length) {
    return value
  }
  const cut = fitting.endsWith('.') ? fitting.slice(0, -1) : fitting
  return SIGNIFICANT_DIGIT.test(cut) || !SIGNIFICANT_DIGIT.test(value) ? cut : `${cut}${MORE}`
}

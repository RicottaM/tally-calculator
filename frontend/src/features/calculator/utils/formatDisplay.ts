const MAX_WHOLE_DIGITS = 12
const UP_TO_TWELVE_DIGITS = /^-?(?:\d\.?){1,12}/

export function formatDisplay(value: string) {
  return shorten(value).replace('-', '−')
}

function shorten(value: string) {
  const [whole = ''] = value.split('.')
  if (whole.replace('-', '').length > MAX_WHOLE_DIGITS) {
    return whole
  }
  const [fitting = value] = UP_TO_TWELVE_DIGITS.exec(value) ?? []
  return fitting.length < value.length && fitting.endsWith('.') ? fitting.slice(0, -1) : fitting
}

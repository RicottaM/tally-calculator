import type { BinaryOperator } from '../types/calculator'

export const OPERATOR_SYMBOLS: Record<BinaryOperator, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
}

export const ROOT_SYMBOL = '√'
export const PERCENT_SYMBOL = '%'
export const EQUALS_SYMBOL = '='
export const POWER_BASE = 'x'
export const POWER_EXPONENT = 'y'

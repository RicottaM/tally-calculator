import type { CalculationRequest } from '@/api/client'

import { EQUALS_SYMBOL, OPERATOR_SYMBOLS, PERCENT_SYMBOL, ROOT_SYMBOL } from '../consts/symbols'
import type { CalculatorState } from '../types/calculator'
import { formatDisplay } from './formatDisplay'

export function formatExpression({ completed, pending }: CalculatorState) {
  if (completed) {
    return `${formatRequest(completed)} ${EQUALS_SYMBOL}`
  }
  return pending ? `${formatDisplay(pending.left)} ${OPERATOR_SYMBOLS[pending.operator]}` : ''
}

export function formatRequest(request: CalculationRequest) {
  switch (request.operation) {
    case 'sqrt':
      return `${ROOT_SYMBOL}${formatDisplay(request.operands.value)}`
    case 'percent':
      return `${formatDisplay(request.operands.value)} ${PERCENT_SYMBOL}`
    case 'power':
      return pair(request.operands.base, OPERATOR_SYMBOLS.power, request.operands.exponent)
    default:
      return pair(request.operands.a, OPERATOR_SYMBOLS[request.operation], request.operands.b)
  }
}

function pair(left: string, symbol: string, right: string) {
  return `${formatDisplay(left)} ${symbol} ${formatDisplay(right)}`
}

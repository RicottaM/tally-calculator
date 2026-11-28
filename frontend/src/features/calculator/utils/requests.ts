import type { CalculationRequest } from '@/api/client'

import type { PendingOperator, UnaryOperation } from '../types/calculator'
import { withoutTrailingPoint } from './editing'

type UnaryRequest = Extract<CalculationRequest, { operation: UnaryOperation }>

export function binaryRequest({ left, operator }: PendingOperator, value: string) {
  const right = withoutTrailingPoint(value)
  const request: CalculationRequest =
    operator === 'power'
      ? { operation: operator, operands: { base: left, exponent: right } }
      : { operation: operator, operands: { a: left, b: right } }
  return request
}

export function unaryRequest(operation: UnaryOperation, value: string): UnaryRequest {
  return { operation, operands: { value: withoutTrailingPoint(value) } }
}

export function isUnary(request: CalculationRequest): request is UnaryRequest {
  return request.operation === 'sqrt' || request.operation === 'percent'
}

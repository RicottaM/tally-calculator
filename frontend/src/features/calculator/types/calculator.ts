import type { CalculationRequest } from '@/api/client'
import type { InlineFailureCode } from '@/api/errors/failureHandling'

export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
export type BinaryOperator = 'add' | 'subtract' | 'multiply' | 'divide' | 'power'
export type UnaryOperation = 'sqrt' | 'percent'
export type BrowseDirection = 'older' | 'newer'

export interface PendingOperator {
  left: string
  operator: BinaryOperator
}

export interface Evaluation {
  request: CalculationRequest
  next: BinaryOperator | null
}

export interface CalculatorState {
  value: string
  entering: boolean
  pending: PendingOperator | null
  completed: CalculationRequest | null
  evaluation: Evaluation | null
  error: InlineFailureCode | null
  draft: CalculatorState | null
}

export type CalculationOutcome = { expression: string } & (
  { result: string } | { error: InlineFailureCode }
)

export type CalculatorAction =
  | { type: 'digit'; digit: Digit }
  | { type: 'decimalPoint' }
  | { type: 'toggleSign' }
  | { type: 'backspace' }
  | { type: 'operator'; operator: BinaryOperator }
  | { type: 'unary'; operation: UnaryOperation }
  | { type: 'equals' }
  | { type: 'clear' }
  | { type: 'reuse'; value: string }
  | { type: 'browse'; value: string }
  | { type: 'restore' }
  | { type: 'resolved'; result: string }
  | { type: 'rejected'; code: InlineFailureCode }

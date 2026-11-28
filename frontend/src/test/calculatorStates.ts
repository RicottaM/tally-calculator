import { expect } from 'vitest'

import type { CalculationRequest } from '@/api/client'
import {
  calculatorReducer,
  initialState,
  type CalculatorAction,
  type CalculatorState,
} from '@/features/calculator/utils/calculatorReducer'

export const division: CalculationRequest = {
  operation: 'divide',
  operands: { a: '129.99', b: '4' },
}
export const subtraction: CalculationRequest = {
  operation: 'subtract',
  operands: { a: '20', b: '5' },
}
export const percentOfTen: CalculationRequest = { operation: 'percent', operands: { value: '10' } }

function frozen<Value>(value: Value): Value {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(frozen)
  }
  return Object.freeze(value)
}

export function state(changes: Partial<CalculatorState> = {}): CalculatorState {
  return frozen(structuredClone({ ...initialState, ...changes }))
}

export const states = {
  initial: state(),
  typing: state({ value: '12', entering: true }),
  operatorChosen: state({ value: '20', pending: { left: '20', operator: 'subtract' } }),
  secondOperand: state({
    value: '5',
    entering: true,
    pending: { left: '20', operator: 'subtract' },
  }),
  result: state({ value: '32.4975', completed: division }),
  unaryOperand: state({
    value: '0.1',
    pending: { left: '200', operator: 'multiply' },
    completed: percentOfTen,
  }),
  failed: state({ value: '-4', error: 'negative_square_root' }),
}

export type StateKind = keyof typeof states
export type Transition = [StateKind, CalculatorAction, Partial<CalculatorState>]

export const kinds = Object.keys(states) as StateKind[]

export function expectTransition(...[kind, action, changes]: Transition) {
  expect(calculatorReducer(states[kind], action)).toEqual({ ...states[kind], ...changes })
}

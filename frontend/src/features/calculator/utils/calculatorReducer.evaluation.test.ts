import { describe, expect, it } from 'vitest'

import type { CalculationRequest } from '@/api/client'
import {
  expectTransition,
  kinds,
  state,
  states,
  subtraction,
  type Transition,
} from './reducerStates'

import type { CalculatorAction, CalculatorState } from '../types/calculator'
import { calculatorReducer } from './calculatorReducer'

type Operator = NonNullable<CalculatorState['pending']>['operator']

const add: CalculatorAction = { type: 'operator', operator: 'add' }
const equals: CalculatorAction = { type: 'equals' }
const sqrt: CalculatorAction = { type: 'unary', operation: 'sqrt' }
const percent: CalculatorAction = { type: 'unary', operation: 'percent' }
const resolved: CalculatorAction = { type: 'resolved', result: '15' }
const rejected: CalculatorAction = { type: 'rejected', code: 'division_by_zero' }

const inputs: CalculatorAction[] = [
  { type: 'digit', digit: '7' },
  { type: 'decimalPoint' },
  { type: 'toggleSign' },
  { type: 'backspace' },
  { type: 'clear' },
  add,
  equals,
  sqrt,
  percent,
]

const multiplication: CalculationRequest = {
  operation: 'multiply',
  operands: { a: '200', b: '0.1' },
}
const repeated: CalculationRequest = { operation: 'subtract', operands: { a: '20', b: '20' } }
const rootOfTwelve: CalculationRequest = { operation: 'sqrt', operands: { value: '12' } }
const percentOfFive: CalculationRequest = { operation: 'percent', operands: { value: '5' } }
const kept = { left: '20', operator: 'subtract' } as const

const transitions: Transition[] = [
  ['initial', add, { pending: { left: '0', operator: 'add' } }],
  ['typing', add, { pending: { left: '12', operator: 'add' }, entering: false }],
  ['operatorChosen', add, { pending: { left: '20', operator: 'add' } }],
  ['secondOperand', add, { evaluation: { request: subtraction, next: 'add' } }],
  ['result', add, { pending: { left: '32.4975', operator: 'add' }, completed: null }],
  ['unaryOperand', add, { evaluation: { request: multiplication, next: 'add' } }],
  ['failed', add, { pending: { left: '-4', operator: 'add' }, error: null }],

  ['initial', equals, {}],
  ['typing', equals, {}],
  ['operatorChosen', equals, { evaluation: { request: repeated, next: null } }],
  ['secondOperand', equals, { evaluation: { request: subtraction, next: null } }],
  ['result', equals, {}],
  ['unaryOperand', equals, { evaluation: { request: multiplication, next: null } }],
  ['failed', equals, {}],

  ...kinds.flatMap((kind): Transition[] => [
    [kind, resolved, {}],
    [kind, rejected, {}],
  ]),
]

const requests: [Operator, CalculationRequest][] = [
  ['add', { operation: 'add', operands: { a: '2', b: '10' } }],
  ['subtract', { operation: 'subtract', operands: { a: '2', b: '10' } }],
  ['multiply', { operation: 'multiply', operands: { a: '2', b: '10' } }],
  ['divide', { operation: 'divide', operands: { a: '2', b: '10' } }],
  ['power', { operation: 'power', operands: { base: '2', exponent: '10' } }],
]

function awaiting(from: CalculatorState, request: CalculationRequest, next: Operator | null) {
  return state({ ...from, evaluation: { request, next } })
}

const answers: [string, CalculatorState, CalculatorAction, CalculatorState][] = [
  [
    'a result replaces the pair and keeps the request for the expression line',
    awaiting(states.secondOperand, subtraction, null),
    resolved,
    state({ value: '15', completed: subtraction }),
  ],
  [
    'a chained result becomes the left operand of the next operator',
    awaiting(states.secondOperand, subtraction, 'add'),
    resolved,
    state({ value: '15', pending: { left: '15', operator: 'add' } }),
  ],
  [
    'a unary result is kept in full',
    awaiting(states.typing, rootOfTwelve, null),
    { type: 'resolved', result: '3.46410161513775458705' },
    state({ value: '3.46410161513775458705', completed: rootOfTwelve }),
  ],
  [
    'a unary result leaves the pending operator in place',
    awaiting(states.secondOperand, percentOfFive, null),
    { type: 'resolved', result: '0.05' },
    state({ value: '0.05', pending: kept, completed: percentOfFive }),
  ],
  [
    'a result clears an earlier error',
    awaiting(states.failed, { operation: 'percent', operands: { value: '-4' } }, null),
    { type: 'resolved', result: '-0.04' },
    state({ value: '-0.04', completed: { operation: 'percent', operands: { value: '-4' } } }),
  ],
  [
    'an input error drops the pending operator and keeps the value',
    awaiting(states.secondOperand, subtraction, null),
    rejected,
    state({ value: '5', error: 'division_by_zero' }),
  ],
  [
    'an input error while chaining drops the next operator too',
    awaiting(states.secondOperand, subtraction, 'add'),
    { type: 'rejected', code: 'result_out_of_range' },
    state({ value: '5', error: 'result_out_of_range' }),
  ],
  [
    'an input error from a unary operation keeps the value',
    awaiting(states.typing, rootOfTwelve, null),
    { type: 'rejected', code: 'negative_square_root' },
    state({ value: '12', error: 'negative_square_root' }),
  ],
  [
    'an input error from a unary operation keeps the pending operator',
    awaiting(states.secondOperand, percentOfFive, null),
    { type: 'rejected', code: 'invalid_operand' },
    state({ value: '5', pending: kept, error: 'invalid_operand' }),
  ],
]

describe('calculator reducer: operators and evaluation', () => {
  it.each(transitions)('%s + %j', expectTransition)

  it.each(kinds)('%s + a unary operation asks for it on the current value', (kind) => {
    const { value } = states[kind]

    for (const operation of ['sqrt', 'percent'] as const) {
      expectTransition(
        kind,
        { type: 'unary', operation },
        {
          evaluation: { request: { operation, operands: { value } }, next: null },
        },
      )
    }
  })

  it.each(requests)('%s builds the request the contract defines', (operator, request) => {
    const pair = state({ value: '10', entering: true, pending: { left: '2', operator } })

    expect(calculatorReducer(pair, equals).evaluation).toEqual({ request, next: null })
  })

  it('never sends a number that ends with a decimal point', () => {
    const pair = state({
      value: '5.',
      entering: true,
      pending: { left: '20', operator: 'subtract' },
    })

    expect(calculatorReducer(pair, equals).evaluation?.request).toEqual(subtraction)
    expect(calculatorReducer(pair, sqrt).evaluation?.request.operands).toEqual({ value: '5' })
  })

  it.each(answers)('%s', (_, before, action, after) => {
    expect(calculatorReducer(before, action)).toEqual(after)
  })

  it.each(kinds)('%s: any key pressed while waiting abandons the request', (kind) => {
    const waiting = awaiting(states[kind], subtraction, null)

    for (const input of inputs) {
      expect(calculatorReducer(waiting, input)).toEqual(calculatorReducer(states[kind], input))
    }
  })
})

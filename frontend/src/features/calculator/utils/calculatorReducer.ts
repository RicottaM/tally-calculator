import type { InlineFailureCode } from '@/api/errors/failureHandling'

import type { BinaryOperator, CalculatorAction, CalculatorState } from '../types/calculator'
import { appendDigit, appendPoint, removeLast, toggleSign, withoutTrailingPoint } from './editing'
import { binaryRequest, isUnary, unaryRequest } from './requests'

type InputAction = Exclude<
  CalculatorAction,
  { type: 'resolved' | 'rejected' | 'browse' | 'restore' }
>

export const initialState: CalculatorState = {
  value: '0',
  entering: false,
  pending: null,
  completed: null,
  evaluation: null,
  error: null,
  draft: null,
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction,
): CalculatorState {
  const settled = { ...state, evaluation: null, draft: null }
  switch (action.type) {
    case 'resolved':
      return resolve(state, action.result)
    case 'rejected':
      return reject(state, action.code)
    case 'browse':
      return {
        ...applyInput(settled, { type: 'reuse', value: action.value }),
        draft: state.draft ?? settled,
      }
    case 'restore':
      return state.draft ?? state
    default:
      return applyInput(settled, action)
  }
}

function applyInput(state: CalculatorState, action: InputAction): CalculatorState {
  const { value, entering, pending } = state
  switch (action.type) {
    case 'digit':
      return entering
        ? { ...state, value: appendDigit(value, action.digit) }
        : startNumber(state, action.digit)
    case 'decimalPoint':
      return entering ? { ...state, value: appendPoint(value) } : startNumber(state, '0.')
    case 'toggleSign':
      return { ...state, value: toggleSign(value) }
    case 'backspace':
      return entering ? { ...state, value: removeLast(value) } : state
    case 'operator':
      return chooseOperator(state, action.operator)
    case 'unary':
      return {
        ...state,
        evaluation: { request: unaryRequest(action.operation, value), next: null },
      }
    case 'equals':
      return pending
        ? { ...state, evaluation: { request: binaryRequest(pending, value), next: null } }
        : state
    case 'clear':
      return initialState
    case 'reuse':
      return { ...state, value: action.value, entering: false, completed: null, error: null }
  }
}

function startNumber(state: CalculatorState, value: string): CalculatorState {
  return { ...state, value, entering: true, completed: null, error: null }
}

function chooseOperator(state: CalculatorState, operator: BinaryOperator): CalculatorState {
  const { pending, entering, completed } = state
  if (pending && (entering || completed)) {
    return {
      ...state,
      evaluation: { request: binaryRequest(pending, state.value), next: operator },
    }
  }
  const left = withoutTrailingPoint(state.value)
  return {
    ...state,
    value: left,
    entering: false,
    pending: { left, operator },
    completed: null,
    error: null,
  }
}

function resolve(state: CalculatorState, result: string): CalculatorState {
  if (!state.evaluation) {
    return state
  }
  const { request, next } = state.evaluation
  if (isUnary(request)) {
    return {
      ...state,
      value: result,
      entering: false,
      completed: request,
      evaluation: null,
      error: null,
    }
  }
  return {
    ...initialState,
    value: result,
    pending: next ? { left: result, operator: next } : null,
    completed: next ? null : request,
  }
}

function reject(state: CalculatorState, code: InlineFailureCode): CalculatorState {
  if (!state.evaluation) {
    return state
  }
  const failed = { value: state.value, error: code }
  return isUnary(state.evaluation.request)
    ? { ...state, ...failed, entering: false, completed: null, evaluation: null }
    : { ...initialState, ...failed }
}

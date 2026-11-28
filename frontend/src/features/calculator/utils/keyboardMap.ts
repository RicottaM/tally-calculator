import type { BinaryOperator, CalculatorAction, Digit } from '../types/calculator'

type PressedKey = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>

const operators = new Map<string, BinaryOperator>([
  ['+', 'add'],
  ['-', 'subtract'],
  ['*', 'multiply'],
  ['x', 'multiply'],
  ['/', 'divide'],
  ['^', 'power'],
])

const others = new Map<string, CalculatorAction>([
  ['.', { type: 'decimalPoint' }],
  [',', { type: 'decimalPoint' }],
  ['%', { type: 'unary', operation: 'percent' }],
  ['Enter', { type: 'equals' }],
  ['=', { type: 'equals' }],
  ['Backspace', { type: 'backspace' }],
  ['Escape', { type: 'clear' }],
])

export function actionForKey({ key, ctrlKey, metaKey, altKey }: PressedKey) {
  if (ctrlKey || metaKey || altKey) {
    return undefined
  }
  if (isDigit(key)) {
    return { type: 'digit', digit: key } satisfies CalculatorAction
  }
  const operator = operators.get(key)
  return operator ? ({ type: 'operator', operator } satisfies CalculatorAction) : others.get(key)
}

function isDigit(key: string): key is Digit {
  return /^\d$/.test(key)
}

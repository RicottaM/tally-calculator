import type { BinaryOperator, BrowseDirection, CalculatorAction, Digit } from '../types/calculator'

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

const directions = new Map<string, BrowseDirection>([
  ['ArrowUp', 'older'],
  ['ArrowDown', 'newer'],
])

export function directionForKey(pressed: PressedKey) {
  return hasModifier(pressed) ? undefined : directions.get(pressed.key)
}

export function actionForKey(pressed: PressedKey) {
  const { key } = pressed
  if (hasModifier(pressed)) {
    return undefined
  }
  if (isDigit(key)) {
    return { type: 'digit', digit: key } satisfies CalculatorAction
  }
  const operator = operators.get(key)
  return operator ? ({ type: 'operator', operator } satisfies CalculatorAction) : others.get(key)
}

function hasModifier({ ctrlKey, metaKey, altKey }: PressedKey) {
  return ctrlKey || metaKey || altKey
}

function isDigit(key: string): key is Digit {
  return /^\d$/.test(key)
}

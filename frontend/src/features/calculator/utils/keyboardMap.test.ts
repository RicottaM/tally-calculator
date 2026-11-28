import { describe, expect, it } from 'vitest'

import type { CalculatorAction } from './calculatorReducer'
import { actionForKey } from './keyboardMap'

const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

const keys: [string, CalculatorAction][] = [
  ...digits.map((digit): [string, CalculatorAction] => [digit, { type: 'digit', digit }]),
  ['.', { type: 'decimalPoint' }],
  [',', { type: 'decimalPoint' }],
  ['+', { type: 'operator', operator: 'add' }],
  ['-', { type: 'operator', operator: 'subtract' }],
  ['*', { type: 'operator', operator: 'multiply' }],
  ['x', { type: 'operator', operator: 'multiply' }],
  ['/', { type: 'operator', operator: 'divide' }],
  ['^', { type: 'operator', operator: 'power' }],
  ['%', { type: 'unary', operation: 'percent' }],
  ['Enter', { type: 'equals' }],
  ['=', { type: 'equals' }],
  ['Backspace', { type: 'backspace' }],
  ['Escape', { type: 'clear' }],
]

function keydown(key: string, modifiers: KeyboardEventInit = {}) {
  return new KeyboardEvent('keydown', { key, ...modifiers })
}

describe('keyboard map', () => {
  it.each(keys)('%s maps to %j', (key, action) => {
    expect(actionForKey(keydown(key))).toEqual(action)
  })

  it.each(['a', ' ', 'Tab', 'Shift', 'F5', 'Delete'])('%s is not a calculator key', (key) => {
    expect(actionForKey(keydown(key))).toBeUndefined()
  })

  it.each(['ctrlKey', 'metaKey', 'altKey'] as const)(
    'ignores every key while %s is held',
    (held) => {
      for (const [key] of keys) {
        expect(actionForKey(keydown(key, { [held]: true }))).toBeUndefined()
      }
    },
  )

  it('accepts Shift, which some layouts need for + * % and ^', () => {
    expect(actionForKey(keydown('+', { shiftKey: true }))).toEqual({
      type: 'operator',
      operator: 'add',
    })
  })
})

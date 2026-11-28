import type { KeySize, KeySurface } from '@/components/ui/Key'
import type { TranslationKey } from '@/i18n/i18n'

import type { CalculatorAction, Digit } from '../types/calculator'
import { EQUALS_SYMBOL, OPERATOR_SYMBOLS, PERCENT_SYMBOL } from './symbols'

export type KeyFace = 'backspace' | 'power'

export interface KeyDefinition {
  action: CalculatorAction
  surface: KeySurface
  size: KeySize
  wide?: boolean
  label?: string
  labelKey?: TranslationKey
  face?: KeyFace
  nameKey?: TranslationKey
}

function digit(value: Digit): KeyDefinition {
  return { action: { type: 'digit', digit: value }, surface: 'digit', size: 'digit', label: value }
}

function operator(
  name: 'divide' | 'multiply' | 'subtract' | 'add',
  nameKey: TranslationKey,
): KeyDefinition {
  return {
    action: { type: 'operator', operator: name },
    surface: 'operator',
    size: 'operator',
    label: OPERATOR_SYMBOLS[name],
    nameKey,
  }
}

const fn = { surface: 'function', size: 'function' } as const

export const KEYS: KeyDefinition[] = [
  { ...fn, action: { type: 'clear' }, labelKey: 'keys.clearLabel', nameKey: 'keys.clear' },
  { ...fn, action: { type: 'backspace' }, face: 'backspace', nameKey: 'keys.backspace' },
  { ...fn, action: { type: 'unary', operation: 'sqrt' }, label: '√x', nameKey: 'keys.squareRoot' },
  { ...fn, action: { type: 'operator', operator: 'power' }, face: 'power', nameKey: 'keys.power' },
  digit('7'),
  digit('8'),
  digit('9'),
  operator('divide', 'keys.divide'),
  digit('4'),
  digit('5'),
  digit('6'),
  operator('multiply', 'keys.multiply'),
  digit('1'),
  digit('2'),
  digit('3'),
  operator('subtract', 'keys.subtract'),
  {
    action: { type: 'toggleSign' },
    surface: 'digit',
    size: 'sign',
    label: '±',
    nameKey: 'keys.toggleSign',
  },
  digit('0'),
  {
    action: { type: 'decimalPoint' },
    surface: 'digit',
    size: 'digit',
    label: '.',
    nameKey: 'keys.decimalPoint',
  },
  operator('add', 'keys.add'),
  {
    action: { type: 'unary', operation: 'percent' },
    surface: 'function',
    size: 'percent',
    label: PERCENT_SYMBOL,
    nameKey: 'keys.percent',
  },
  {
    action: { type: 'equals' },
    surface: 'equals',
    size: 'equals',
    wide: true,
    label: EQUALS_SYMBOL,
    nameKey: 'keys.equals',
  },
]

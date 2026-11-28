import type { TranslationKey } from '@/i18n/i18n'

export interface Shortcut {
  keys: string[]
  labelKey: TranslationKey
}

export const SHORTCUTS: Shortcut[] = [
  { keys: ['0–9'], labelKey: 'shortcuts.digits' },
  { keys: ['.', ','], labelKey: 'shortcuts.decimalPoint' },
  { keys: ['+'], labelKey: 'shortcuts.add' },
  { keys: ['-'], labelKey: 'shortcuts.subtract' },
  { keys: ['*'], labelKey: 'shortcuts.multiply' },
  { keys: ['/'], labelKey: 'shortcuts.divide' },
  { keys: ['^'], labelKey: 'shortcuts.power' },
  { keys: ['%'], labelKey: 'shortcuts.percent' },
  { keys: ['Enter'], labelKey: 'shortcuts.equals' },
  { keys: ['Backspace'], labelKey: 'shortcuts.deleteDigit' },
  { keys: ['Esc'], labelKey: 'shortcuts.clearAll' },
  { keys: ['↑', '↓'], labelKey: 'shortcuts.browseResults' },
]

import type { TranslationKey } from '@/i18n/i18n'

export interface Shortcut {
  capKeys: TranslationKey[]
  labelKey: TranslationKey
}

export const SHORTCUTS: Shortcut[] = [
  { capKeys: ['keyCaps.digits'], labelKey: 'shortcuts.digits' },
  { capKeys: ['keyCaps.point', 'keyCaps.comma'], labelKey: 'shortcuts.decimalPoint' },
  { capKeys: ['keyCaps.plus'], labelKey: 'shortcuts.add' },
  { capKeys: ['keyCaps.minus'], labelKey: 'shortcuts.subtract' },
  { capKeys: ['keyCaps.asterisk'], labelKey: 'shortcuts.multiply' },
  { capKeys: ['keyCaps.slash'], labelKey: 'shortcuts.divide' },
  { capKeys: ['keyCaps.caret'], labelKey: 'shortcuts.power' },
  { capKeys: ['keyCaps.percent'], labelKey: 'shortcuts.percent' },
  { capKeys: ['keyCaps.enter'], labelKey: 'shortcuts.equals' },
  { capKeys: ['keyCaps.backspace'], labelKey: 'shortcuts.deleteDigit' },
  { capKeys: ['keyCaps.escape'], labelKey: 'shortcuts.clearAll' },
  { capKeys: ['keyCaps.up', 'keyCaps.down'], labelKey: 'shortcuts.browseResults' },
]

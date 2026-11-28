import type { Ref } from 'react'

import { Key } from '@/components/ui/Key'
import { useTranslation } from '@/i18n/i18n'
import { SpinnerIcon } from '@/icons'

import { KEYS } from '../consts/keys'
import type { CalculatorAction } from '../types/calculator'
import { KeyFace } from './KeyFace'

interface KeypadProps {
  ref: Ref<HTMLDivElement>
  calculating: boolean
  onPress: (action: CalculatorAction) => void
}

export function Keypad({ ref, calculating, onPress }: KeypadProps) {
  const { t } = useTranslation()

  return (
    <div ref={ref} className="grid grid-cols-4 gap-2 md:gap-2.5">
      {KEYS.map(({ action, surface, size, wide, label, labelKey, face, nameKey }) => {
        const busy = calculating && action.type === 'equals'
        const name = nameKey && t(nameKey)
        return (
          <Key
            key={nameKey ?? label}
            name={busy ? t('calculator.calculating') : name}
            surface={surface}
            size={size}
            wide={wide}
            onPress={() => {
              onPress(action)
            }}
          >
            {busy ? (
              <SpinnerIcon />
            ) : (
              <KeyFace label={labelKey ? t(labelKey) : label} face={face} />
            )}
          </Key>
        )
      })}
    </div>
  )
}

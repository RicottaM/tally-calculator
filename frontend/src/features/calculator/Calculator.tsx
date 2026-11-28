import { useRef } from 'react'

import { useTranslation } from '@/i18n/i18n'

import { Display } from './components/Display'
import { Keypad } from './components/Keypad'
import { Shortcuts } from './components/Shortcuts'
import type { CalculatorController } from './hooks/useCalculator'
import { useDelayed } from './hooks/useDelayed'
import { useKeyboardInput } from './hooks/useKeyboardInput'
import type { BrowseDirection } from './types/calculator'
import { formatDisplay } from './utils/formatDisplay'
import { formatExpression } from './utils/formatExpression'

const SPINNER_DELAY_MS = 150

interface CalculatorProps {
  calculator: CalculatorController
  onBrowse: (direction: BrowseDirection) => void
}

export function Calculator({ calculator, onBrowse }: CalculatorProps) {
  const { t } = useTranslation()
  const { state, press, isPending } = calculator
  const keypad = useRef<HTMLDivElement>(null)
  const calculating = useDelayed(isPending, SPINNER_DELAY_MS)
  useKeyboardInput(
    {
      onAction: press,
      onBrowse: (direction) => {
        if (!isPending) {
          onBrowse(direction)
        }
      },
    },
    keypad,
  )

  return (
    <section aria-label={t('calculator.label')} className="flex flex-col gap-3.5 md:gap-5">
      <Display
        expression={formatExpression(state)}
        value={formatDisplay(state.value)}
        error={state.error}
      />
      <Keypad ref={keypad} calculating={calculating} onPress={press} />
      <Shortcuts />
    </section>
  )
}

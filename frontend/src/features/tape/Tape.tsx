import { useRef } from 'react'

import { useTranslation } from '@/i18n/i18n'

import { ClearTapeButton } from './components/ClearTapeButton'
import { TapeRoll } from './components/TapeRoll'
import { TapeSheet } from './components/TapeSheet'
import { THREE_ROWS } from './consts/layout'
import type { TapeLine } from './utils/tapeSchema'

interface TapeProps {
  lines: TapeLine[]
  selected: number | undefined
  onReuse: (value: string) => void
  onClear: () => void
}

export function Tape({ lines, selected, onReuse, onClear }: TapeProps) {
  const { t } = useTranslation()
  const region = useRef<HTMLElement>(null)
  const total = lines.length

  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label={t('tape.label')}
      className="flex h-full min-h-0 flex-col justify-end"
    >
      {total > 0 && (
        <div className="flex shrink-0 justify-end md:hidden">
          <TapeSheet total={total} focusWithoutTrigger={region}>
            {(close) => (
              <>
                <TapeRoll
                  lines={lines}
                  selected={selected}
                  className="flex-1"
                  onReuse={(value) => {
                    onReuse(value)
                    close()
                  }}
                />
                <ClearTapeButton
                  onClear={() => {
                    close()
                    onClear()
                  }}
                />
              </>
            )}
          </TapeSheet>
        </div>
      )}
      <TapeRoll
        lines={lines}
        selected={selected}
        className={`${THREE_ROWS} md:h-[539px] md:max-h-none`}
        onReuse={onReuse}
      />
      <div aria-hidden="true" className="relative z-1 -mt-3 h-3.5 shrink-0 rounded-full bg-slot" />
      <div className="mt-6 hidden md:flex">
        <ClearTapeButton onClear={onClear} />
      </div>
    </section>
  )
}

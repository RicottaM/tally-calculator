import { failureHandling } from '@/api/errors/failureHandling'
import { RowButton } from '@/components/ui/RowButton'
import { useTranslation } from '@/i18n/i18n'

import { isPrinted, type TapeLine } from '../utils/tapeSchema'

interface TapeRowProps {
  line: TapeLine
  position: number
  active: boolean
  onReuse: (value: string) => void
}

const ROW =
  'grid min-h-11 grid-cols-[34px_minmax(0,1fr)_auto] items-baseline gap-2.5 px-[18px] py-[9px] md:min-h-12 md:px-5 md:py-2.5'

export function TapeRow({ line, position, active, onReuse }: TapeRowProps) {
  const { t } = useTranslation()
  const index = (
    <span className="text-xs text-paper-muted">{`#${String(position + 1).padStart(2, '0')}`}</span>
  )

  return (
    <li className="border-t border-dashed border-paper-divider first:border-t-0">
      {isPrinted(line) ? (
        <RowButton
          name={t('tape.reuse', { value: line.result })}
          className={`${ROW} hover:bg-paper-hover`}
          onPress={() => {
            onReuse(line.result)
          }}
        >
          {index}
          <span className="truncate">{line.expression}</span>
          <span className={`font-semibold ${active ? 'text-paper-accent' : ''}`}>
            {line.result}
          </span>
        </RowButton>
      ) : (
        <div className={ROW}>
          {index}
          <s className="truncate text-paper-muted">{line.expression}</s>
          <span className="text-[13px] font-medium text-error-on-paper">
            {t(failureHandling[line.error].messageKey)}
          </span>
        </div>
      )}
    </li>
  )
}

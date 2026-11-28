import { failureHandling } from '@/api/errors/failureHandling'
import { ListRow } from '@/components/ui/ListRow'
import { useTranslation } from '@/i18n/i18n'

import { ROW_HEIGHT } from '../consts/layout'
import { isPrinted, type TapeLine } from '../utils/tapeSchema'

interface TapeRowProps {
  line: TapeLine
  position: number
  active: boolean
  onReuse: (value: string) => void
}

const EXPRESSION = 'min-w-0 flex-1 basis-24 truncate'

export function TapeRow({ line, position, active, onReuse }: TapeRowProps) {
  const { t } = useTranslation()
  const index = (
    <span className="w-[34px] shrink-0 text-xs text-paper-muted">
      {`#${String(position + 1).padStart(2, '0')}`}
    </span>
  )

  return (
    <li
      aria-current={active ? 'true' : undefined}
      className={`border-t border-dashed border-paper-divider first:border-t-0 ${ROW_HEIGHT}`}
    >
      {isPrinted(line) ? (
        <ListRow
          name={t('tape.reuse', { value: line.result })}
          onPress={() => {
            onReuse(line.result)
          }}
        >
          {index}
          <span className={EXPRESSION}>{line.expression}</span>
          <span
            className={`ml-auto text-right font-semibold break-all ${active ? 'text-paper-accent' : ''}`}
          >
            {line.result}
          </span>
        </ListRow>
      ) : (
        <ListRow>
          {index}
          <s className={`${EXPRESSION} text-paper-muted`}>{line.expression}</s>
          <span className="ml-auto text-right text-[13px] font-medium text-error-on-paper">
            {t(failureHandling[line.error].messageKey)}
          </span>
        </ListRow>
      )}
    </li>
  )
}

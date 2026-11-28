import { failureHandling, type InlineFailureCode } from '@/api/errors/failureHandling'
import { useTranslation } from '@/i18n/i18n'
import { AlertIcon } from '@/icons'

interface DisplayProps {
  expression: string
  value: string
  error: InlineFailureCode | null
}

export function Display({ expression, value, error }: DisplayProps) {
  const { t } = useTranslation()
  const rule = error ? 'border-b-2 border-error pb-[15px]' : 'border-b border-rule pb-4'

  return (
    <div className={`flex flex-col items-end gap-1 px-1 pt-3 md:pt-5 ${rule}`}>
      {error ? (
        <div
          role="alert"
          className="flex min-h-[22px] items-center gap-1.5 font-sans text-[15px] font-medium text-error"
        >
          <AlertIcon />
          {t(failureHandling[error].messageKey)}
        </div>
      ) : (
        <div className="min-h-[22px] font-mono text-[15px] text-text-muted">{expression}</div>
      )}
      <div
        aria-live="polite"
        className="h-12 max-w-full truncate font-mono text-[length:clamp(32px,10.5vw,40px)]/[48px] font-medium tracking-[-0.02em] tabular-nums md:h-[52px] md:text-[44px]/[52px]"
      >
        {value}
      </div>
    </div>
  )
}

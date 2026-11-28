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
      <div className="relative h-[22px] w-full text-right text-[15px]/[22px]">
        {error ? (
          <div
            role="alert"
            className="absolute right-0 bottom-0 flex max-w-full justify-end gap-1.5 font-sans font-medium text-error"
          >
            <span className="flex h-[22px] items-center">
              <AlertIcon />
            </span>
            {t(failureHandling[error].messageKey)}
          </div>
        ) : (
          <div className="truncate font-mono text-text-muted">{expression}</div>
        )}
      </div>
      <div
        aria-live="polite"
        className="h-12 max-w-full truncate font-mono text-[length:clamp(32px,10.5vw,40px)]/[48px] font-medium tracking-[-0.02em] tabular-nums md:h-[52px] md:text-[44px]/[52px]"
      >
        {value}
      </div>
    </div>
  )
}

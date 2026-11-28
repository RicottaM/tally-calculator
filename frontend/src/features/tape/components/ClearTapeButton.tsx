import { TextButton } from '@/components/ui/TextButton'
import { useTranslation } from '@/i18n/i18n'
import { ScissorsIcon } from '@/icons'

export function ClearTapeButton({ onClear }: { onClear: () => void }) {
  const { t } = useTranslation()

  return (
    <TextButton onClick={onClear}>
      <ScissorsIcon />
      {t('tape.clear')}
    </TextButton>
  )
}

import { useTranslation } from '@/i18n/i18n'
import { IconButton } from '@/components/ui/IconButton'
import { MoonIcon, SunIcon } from '@/icons'

import { useTheme } from '../hooks/useTheme'

export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggle } = useTheme()

  return theme === 'dark' ? (
    <IconButton label={t('theme.switchToLight')} onClick={toggle}>
      <SunIcon />
    </IconButton>
  ) : (
    <IconButton label={t('theme.switchToDark')} onClick={toggle}>
      <MoonIcon />
    </IconButton>
  )
}

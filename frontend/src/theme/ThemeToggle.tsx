import { useTranslation } from '../i18n'
import { IconButton } from '../ui/IconButton'
import { MoonIcon, SunIcon } from '../ui/icons'
import { useTheme } from './useTheme'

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

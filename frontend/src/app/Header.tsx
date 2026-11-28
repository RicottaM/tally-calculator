import { useTranslation } from '../i18n'
import { ThemeToggle } from '../theme/ThemeToggle'
import { Logo } from '../ui/Logo'

export function Header() {
  const { t } = useTranslation()

  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <Logo />
        <h1 className="font-mono text-lg font-semibold tracking-[-0.01em]">{t('app.name')}</h1>
      </div>
      <ThemeToggle />
    </header>
  )
}

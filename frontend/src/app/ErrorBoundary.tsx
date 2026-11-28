import { Component, type ReactNode } from 'react'

import { useTranslation } from '../i18n'
import { Button } from '../ui/Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <Fallback /> : this.props.children
  }
}

function Fallback() {
  const { t } = useTranslation()

  return (
    <div
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg p-4 font-sans text-text"
    >
      <p className="text-[15px] font-medium">{t('errorBoundary.message')}</p>
      <Button
        onClick={() => {
          window.location.reload()
        }}
      >
        {t('actions.reload')}
      </Button>
    </div>
  )
}

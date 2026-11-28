import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { createQueryClient, type FailureNotice } from '../api/queryClient'
import { useTranslation } from '../i18n'
import { Toast, ToastRegion } from '../ui/Toast'

export function AppProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [notices, setNotices] = useState<FailureNotice[]>([])
  const [queryClient] = useState(() =>
    createQueryClient({
      onFailure: (notice) => {
        setNotices((current) => [...without(current, notice.code), notice])
      },
      onRecovery: () => {
        setNotices((current) => current.filter((notice) => notice.action !== 'retry'))
      },
    }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ToastRegion toastLabel={t('toast.label')} regionLabel={t('toast.regionLabel')}>
        {children}
        {notices.map((notice) => (
          <Toast
            key={notice.code}
            message={t(notice.messageKey)}
            actionLabel={t(`actions.${notice.action}`)}
            onAction={notice.action === 'retry' ? notice.retry : reload}
            onDismiss={() => {
              setNotices((current) => without(current, notice.code))
            }}
          />
        ))}
      </ToastRegion>
    </QueryClientProvider>
  )
}

function without(notices: FailureNotice[], code: FailureNotice['code']) {
  return notices.filter((notice) => notice.code !== code)
}

function reload() {
  window.location.reload()
}

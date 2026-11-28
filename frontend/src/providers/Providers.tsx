import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { createQueryClient, type FailureNotice } from './queryClient'
import { useTranslation } from '@/i18n/i18n'
import { Toast } from '@/components/ui/Toast'
import { ToastRegion } from '@/components/ui/ToastRegion'

export function Providers({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [notices, setNotices] = useState<FailureNotice[]>([])
  const [queryClient] = useState(() =>
    createQueryClient({
      onFailure: (notice) => {
        setNotices((current) => [
          ...current.filter((shown) => shown.action !== notice.action),
          notice,
        ])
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
            key={notice.action}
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

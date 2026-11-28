import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { Toast } from '@/components/ui/Toast'
import { ToastRegion } from '@/components/ui/ToastRegion'
import { useTranslation, type TranslationKey } from '@/i18n/i18n'

import { createQueryClient } from './queryClient'

export function Providers({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [failure, setFailure] = useState<TranslationKey | null>(null)
  const [queryClient] = useState(() =>
    createQueryClient({
      onFailure: setFailure,
      onRecovery: () => {
        setFailure(null)
      },
    }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ToastRegion toastLabel={t('toast.label')} regionLabel={t('toast.regionLabel')}>
        {children}
        {failure && (
          <Toast
            message={t(failure)}
            onDismiss={() => {
              setFailure(null)
            }}
          />
        )}
      </ToastRegion>
    </QueryClientProvider>
  )
}

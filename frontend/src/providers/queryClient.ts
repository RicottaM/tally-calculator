import { MutationCache, QueryClient } from '@tanstack/react-query'

import type { FailureCode } from '@/api/errors/ApiError'
import { failureHandling, type ToastAction } from '@/api/errors/failureHandling'
import type { TranslationKey } from '@/i18n/i18n'

export interface FailureNotice {
  code: FailureCode
  messageKey: TranslationKey
  action: ToastAction
  retry: () => void
}

interface FailureListeners {
  onFailure: (notice: FailureNotice) => void
  onRecovery: () => void
}

export function createQueryClient({ onFailure, onRecovery }: FailureListeners) {
  return new QueryClient({
    defaultOptions: { mutations: { retry: false, networkMode: 'always' } },
    mutationCache: new MutationCache({
      onSuccess: onRecovery,
      onError: (error, variables, _context, mutation) => {
        const handling = failureHandling[error.code]
        if (handling.channel === 'toast') {
          onFailure({
            code: error.code,
            messageKey: handling.messageKey,
            action: handling.action,
            retry: () => {
              if (mutation.state.status !== 'pending') {
                void mutation.execute(variables).catch(() => undefined)
              }
            },
          })
        }
      },
    }),
  })
}

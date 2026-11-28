import { MutationCache, QueryClient } from '@tanstack/react-query'

import { failureHandling } from '@/api/errors/failureHandling'
import type { TranslationKey } from '@/i18n/i18n'

interface FailureListeners {
  onFailure: (messageKey: TranslationKey) => void
  onRecovery: () => void
}

export function createQueryClient({ onFailure, onRecovery }: FailureListeners) {
  return new QueryClient({
    defaultOptions: { mutations: { retry: false, networkMode: 'always' } },
    mutationCache: new MutationCache({
      onSuccess: onRecovery,
      onError: (error) => {
        const handling = failureHandling[error.code]
        if (handling.channel === 'toast') {
          onFailure(handling.messageKey)
        }
      },
    }),
  })
}

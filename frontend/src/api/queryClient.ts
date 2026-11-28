import { MutationCache, QueryClient } from '@tanstack/react-query'

import type { ApiError, FailureCode } from './ApiError'
import { failureHandling, type ToastAction } from './failureHandling'
import type { TranslationKey } from '../i18n'

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}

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
            retry: () => void mutation.execute(variables).catch(() => undefined),
          })
        }
      },
    }),
  })
}

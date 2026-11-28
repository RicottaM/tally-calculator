import type { ApiError } from '@/api/errors/ApiError'

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}

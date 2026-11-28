import { Providers } from '@/providers/Providers'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { MainLayout } from '@/components/layout/MainLayout'

export function App() {
  return (
    <ErrorBoundary>
      <Providers>
        <MainLayout />
      </Providers>
    </ErrorBoundary>
  )
}

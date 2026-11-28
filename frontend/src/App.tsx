import { AppProviders } from './app/AppProviders'
import { ErrorBoundary } from './app/ErrorBoundary'
import { PageShell } from './app/PageShell'

export function App() {
  return (
    <ErrorBoundary>
      <AppProviders>
        <PageShell />
      </AppProviders>
    </ErrorBoundary>
  )
}

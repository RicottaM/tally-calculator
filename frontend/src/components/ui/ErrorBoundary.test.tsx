import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { ErrorBoundary } from './ErrorBoundary'

const content = 'Calculator'

function Working() {
  return <p>{content}</p>
}

function Broken(): never {
  throw new Error('rendering failed')
}

it('renders its children while nothing fails', () => {
  render(
    <ErrorBoundary>
      <Working />
    </ErrorBoundary>,
  )

  expect(screen.getByText(content)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument()
})

it('catches a rendering failure and shows a plain fallback with a reload action', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)

  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  )

  expect(screen.getByText('Something went wrong')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Reload' })).toBeEnabled()
})

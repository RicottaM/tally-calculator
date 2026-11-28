import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { App } from './App'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('renders the placeholder page without errors', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

  render(<App />)

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tally')
  expect(consoleError).not.toHaveBeenCalled()
})

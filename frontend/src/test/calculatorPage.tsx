import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { vi } from 'vitest'

import { Calculator } from '@/features/calculator'
import { Providers } from '@/providers/Providers'

import {
  mockOperation,
  type OperationBody,
  type OperationPath,
  type OperationResponse,
} from './server'

const finePointerWithHover = /prefers-color-scheme: light|hover: hover|pointer: fine/

function assumeFinePointer() {
  const matchMedia = window.matchMedia.bind(window)
  window.matchMedia = (query) =>
    Object.assign(matchMedia(query), { matches: finePointerWithHover.test(query) })
}

export function openCalculator({ fakeTimers = false } = {}) {
  assumeFinePointer()
  if (fakeTimers) {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  }
  const user = userEvent.setup(
    fakeTimers ? { advanceTimers: vi.advanceTimersByTime, pointerEventsCheck: 0 } : {},
  )
  render(
    <Providers>
      <Calculator />
    </Providers>,
  )
  return user
}

export function calculator() {
  return screen.getByRole('region', { name: 'Calculator' })
}

export function liveRegions() {
  return [...calculator().querySelectorAll('[aria-live="polite"]')]
}

export function shownValue() {
  return liveRegions()[0]?.textContent.trim()
}

export async function press(user: UserEvent, ...keys: string[]) {
  for (const name of keys) {
    await user.click(screen.getByRole('button', { name }))
  }
}

export function answer<Path extends OperationPath>(
  path: Path,
  respond: () => OperationResponse | Promise<OperationResponse>,
) {
  const requests: OperationBody<Path>[] = []
  mockOperation(path, async ({ request }) => {
    requests.push(await request.json())
    return respond()
  })
  return requests
}

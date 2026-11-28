import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, vi } from 'vitest'

import type { CalculationRequest } from '@/api/client'
import { useCalculate } from '@/api/mutations/useCalculate'
import { Providers } from '@/providers/Providers'

import { mockOperation, type OperationResponse } from './server'

export const request: CalculationRequest = {
  operation: 'divide',
  operands: { a: '129.99', b: '4' },
}
const calculateLabel = 'Calculate'
function Probe() {
  const { mutate, data, error } = useCalculate()
  return (
    <>
      <button
        onClick={() => {
          mutate(request)
        }}
      >
        {calculateLabel}
      </button>
      <output>{data}</output>
      <p>{error?.code}</p>
    </>
  )
}

export function setup() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime, pointerEventsCheck: 0 })
  render(
    <Providers>
      <Probe />
    </Providers>,
  )
  return { user, calculate: () => user.click(screen.getByRole('button', { name: calculateLabel })) }
}

export function toasts() {
  return screen.queryAllByRole('status').filter((status) => within(status).queryByRole('button'))
}

export function theOnlyToast() {
  const [toast, ...others] = toasts()
  expect(others).toHaveLength(0)
  if (!toast) throw new Error('no toast is shown')
  return within(toast)
}

export function aLongTimePasses() {
  return act(() => vi.advanceTimersByTimeAsync(60_000))
}

export function answerDivision(respond: () => OperationResponse) {
  const requests: unknown[] = []
  mockOperation('/api/v1/divide', async ({ request: sent }) => {
    requests.push(await sent.json())
    return respond()
  })
  return requests
}

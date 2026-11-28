import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CalculationRequest } from '@/api/client'
import { useCalculate } from '@/api/mutations/useCalculate'
import {
  mockOperation,
  problem,
  result,
  type ErrorCode,
  type OperationResponse,
} from '@/test/server'
import { Providers } from './Providers'

const request: CalculationRequest = { operation: 'divide', operands: { a: '129.99', b: '4' } }
const calculateLabel = 'Calculate'

const toastCases: [string, () => OperationResponse, string, string][] = [
  [
    'internal_error',
    () => problem('internal_error'),
    'The calculation service ran into a problem',
    'Retry',
  ],
  ['a network failure', () => HttpResponse.error(), "Can't reach the calculation service", 'Retry'],
  [
    'malformed_request',
    () => problem('malformed_request'),
    'The request was not understood. Reload the page',
    'Reload',
  ],
]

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

function setup() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime, pointerEventsCheck: 0 })
  render(
    <Providers>
      <Probe />
    </Providers>,
  )
  return { user, calculate: () => user.click(screen.getByRole('button', { name: calculateLabel })) }
}

function toasts() {
  return screen.queryAllByRole('status').filter((status) => within(status).queryByRole('button'))
}

function theOnlyToast() {
  const [toast, ...others] = toasts()
  expect(others).toHaveLength(0)
  if (!toast) throw new Error('no toast is shown')
  return within(toast)
}

function aLongTimePasses() {
  return act(() => vi.advanceTimersByTimeAsync(60_000))
}

describe('useCalculate inside the app providers', () => {
  let requests: unknown[]

  beforeEach(() => {
    requests = []
  })

  function answer(respond: () => OperationResponse) {
    mockOperation('/api/v1/divide', async ({ request: sent }) => {
      requests.push(await sent.json())
      return respond()
    })
  }

  it('gives the caller the result of a calculation', async () => {
    answer(() => result('32.4975'))
    const { calculate } = setup()

    await calculate()

    expect(await screen.findByText('32.4975')).toBeVisible()
    expect(requests).toEqual([request.operands])
  })

  it.each<ErrorCode>(['division_by_zero', 'invalid_operand', 'malformed_request'])(
    'never retries the 4xx failure %s',
    async (code) => {
      answer(() => problem(code))
      const { calculate } = setup()

      await calculate()
      await screen.findByText(code)
      await aLongTimePasses()

      expect(requests).toHaveLength(1)
    },
  )

  it('leaves an inline failure to the caller and raises no toast', async () => {
    answer(() => problem('division_by_zero'))
    const { calculate } = setup()

    await calculate()

    expect(await screen.findByText('division_by_zero')).toBeVisible()
    expect(toasts()).toHaveLength(0)
  })

  it.each(toastCases)(
    'handles %s globally with a status toast and one action',
    async (_, respond, message, action) => {
      answer(respond)
      const { calculate } = setup()

      await calculate()
      await screen.findByRole('button', { name: action })

      expect(theOnlyToast().getByText(message)).toBeVisible()
      expect(theOnlyToast().getAllByRole('button')).toHaveLength(1)
    },
  )

  it('keeps the toast until dismissed and never shows the same message twice', async () => {
    answer(() => problem('internal_error'))
    const { calculate } = setup()

    await calculate()
    await screen.findByRole('button', { name: 'Retry' })
    await calculate()
    await waitFor(() => {
      expect(requests).toHaveLength(2)
    })
    await aLongTimePasses()

    expect(toasts()).toHaveLength(1)
  })

  it('keeps the same toast on screen while a retry is running and after it fails', async () => {
    answer(() => problem('internal_error'))
    const { user, calculate } = setup()

    await calculate()
    const retry = await screen.findByRole('button', { name: 'Retry' })
    await user.click(retry)

    expect(retry).toBeInTheDocument()
    await waitFor(() => {
      expect(requests).toHaveLength(2)
    })
    await aLongTimePasses()
    expect(retry).toBeInTheDocument()
    expect(toasts()).toHaveLength(1)
  })

  it('sends one request when Retry is pressed twice in a row', async () => {
    answer(() => problem('internal_error'))
    const { user, calculate } = setup()

    await calculate()
    const retry = await screen.findByRole('button', { name: 'Retry' })
    await user.dblClick(retry)
    await aLongTimePasses()

    expect(requests).toHaveLength(2)
  })

  it('replaces the toast when a retry fails for a different reason', async () => {
    let reachable = false
    const unreachable = () => HttpResponse.error() as OperationResponse
    answer(() => (reachable ? problem('internal_error') : unreachable()))
    const { user, calculate } = setup()

    await calculate()
    reachable = true
    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('The calculation service ran into a problem')).toBeVisible()
    expect(toasts()).toHaveLength(1)
  })

  it('keeps keyboard focus on Retry when the message changes', async () => {
    let reachable = false
    const unreachable = () => HttpResponse.error() as OperationResponse
    answer(() => (reachable ? problem('internal_error') : unreachable()))
    const { user, calculate } = setup()

    await calculate()
    reachable = true
    const retry = await screen.findByRole('button', { name: 'Retry' })
    retry.focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByText('The calculation service ran into a problem')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus()
  })

  it('repeats the same request on Retry and removes the toast once it succeeds', async () => {
    let healthy = false
    answer(() => (healthy ? result('32.4975') : problem('internal_error')))
    const { user, calculate } = setup()

    await calculate()
    healthy = true
    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('32.4975')).toBeVisible()
    expect(requests).toEqual([request.operands, request.operands])
    await waitFor(() => {
      expect(toasts()).toHaveLength(0)
    })
  })
})

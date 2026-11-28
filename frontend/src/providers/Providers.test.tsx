import { screen, waitFor } from '@testing-library/react'
import { HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import {
  aLongTimePasses,
  secondsPass,
  answerDivision,
  request,
  setup,
  theOnlyToast,
  toasts,
} from '@/test/calculationProbe'
import { problem, result, type ErrorCode, type OperationResponse } from '@/test/server'

const toastCases: [string, () => OperationResponse, string][] = [
  ['internal_error', () => problem('internal_error'), 'The calculation service ran into a problem'],
  ['a network failure', () => HttpResponse.error(), "Can't reach the calculation service"],
  [
    'malformed_request',
    () => problem('malformed_request'),
    'The request was not understood. Reload the page',
  ],
]

describe('useCalculate inside the app providers', () => {
  it('gives the caller the result of a calculation', async () => {
    const requests = answerDivision(() => result('32.4975'))
    const { calculate } = setup()

    await calculate()

    expect(await screen.findByText('32.4975')).toBeVisible()
    expect(requests).toEqual([request.operands])
  })

  it.each<ErrorCode>(['division_by_zero', 'invalid_operand', 'malformed_request'])(
    'never retries the 4xx failure %s',
    async (code) => {
      const requests = answerDivision(() => problem(code))
      const { calculate } = setup()

      await calculate()
      await screen.findByText(code)
      await aLongTimePasses()

      expect(requests).toHaveLength(1)
    },
  )

  it('leaves an inline failure to the caller and raises no toast', async () => {
    answerDivision(() => problem('division_by_zero'))
    const { calculate } = setup()

    await calculate()

    expect(await screen.findByText('division_by_zero')).toBeVisible()
    expect(toasts()).toHaveLength(0)
  })

  it.each(toastCases)(
    'handles %s globally with a status toast that has no button',
    async (_, respond, message) => {
      answerDivision(respond)
      const { calculate } = setup()

      await calculate()

      expect(await screen.findByText(message)).toBeVisible()
      expect(theOnlyToast().getByText(message)).toBeVisible()
      expect(theOnlyToast().queryByRole('button')).not.toBeInTheDocument()
    },
  )

  it('shows one toast at a time, with the latest failure', async () => {
    let reachable = false
    const unreachable = () => HttpResponse.error() as OperationResponse
    answerDivision(() => (reachable ? problem('internal_error') : unreachable()))
    const { calculate } = setup()

    await calculate()
    await screen.findByText("Can't reach the calculation service")
    reachable = true
    await calculate()

    expect(await screen.findByText('The calculation service ran into a problem')).toBeVisible()
    expect(toasts()).toHaveLength(1)
  })

  it('removes the toast once a calculation succeeds', async () => {
    let healthy = false
    const requests = answerDivision(() => (healthy ? result('32.4975') : problem('internal_error')))
    const { calculate } = setup()

    await calculate()
    await screen.findByText('The calculation service ran into a problem')
    healthy = true
    await calculate()

    expect(await screen.findByText('32.4975')).toBeVisible()
    expect(requests).toEqual([request.operands, request.operands])
    await waitFor(() => {
      expect(toasts()).toHaveLength(0)
    })
  })

  it('hides the toast by itself after 6 seconds', async () => {
    answerDivision(() => problem('internal_error'))
    const { calculate } = setup()

    await calculate()
    await screen.findByText('The calculation service ran into a problem')
    await secondsPass(5)
    expect(toasts()).toHaveLength(1)

    await secondsPass(2)
    expect(toasts()).toHaveLength(0)
  })

  it('gives a repeated failure its own 6 seconds', async () => {
    const requests = answerDivision(() => problem('internal_error'))
    const { calculate } = setup()

    await calculate()
    await screen.findByText('The calculation service ran into a problem')
    await secondsPass(5)
    await calculate()
    await waitFor(() => {
      expect(requests).toHaveLength(2)
    })
    await secondsPass(3)
    expect(toasts()).toHaveLength(1)

    await secondsPass(4)
    expect(toasts()).toHaveLength(0)
  })
})

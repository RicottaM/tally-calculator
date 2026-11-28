import { screen, waitFor } from '@testing-library/react'
import { HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import {
  aLongTimePasses,
  answerDivision,
  request,
  setup,
  theOnlyToast,
  toasts,
} from '@/test/calculationProbe'
import { problem, result, type ErrorCode, type OperationResponse } from '@/test/server'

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
    'handles %s globally with a status toast and one action',
    async (_, respond, message, action) => {
      answerDivision(respond)
      const { calculate } = setup()

      await calculate()
      await screen.findByRole('button', { name: action })

      expect(theOnlyToast().getByText(message)).toBeVisible()
      expect(theOnlyToast().getAllByRole('button')).toHaveLength(1)
    },
  )

  it('keeps the toast until dismissed and never shows the same message twice', async () => {
    const requests = answerDivision(() => problem('internal_error'))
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
})

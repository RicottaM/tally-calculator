import { screen, waitFor } from '@testing-library/react'
import { HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { aLongTimePasses, answerDivision, request, setup, toasts } from '@/test/calculationProbe'
import { problem, result, type OperationResponse } from '@/test/server'

describe('retrying from the toast', () => {
  it('keeps the same toast on screen while a retry is running and after it fails', async () => {
    const requests = answerDivision(() => problem('internal_error'))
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
    const requests = answerDivision(() => problem('internal_error'))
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
    answerDivision(() => (reachable ? problem('internal_error') : unreachable()))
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
    answerDivision(() => (reachable ? problem('internal_error') : unreachable()))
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
    const requests = answerDivision(() => (healthy ? result('32.4975') : problem('internal_error')))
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

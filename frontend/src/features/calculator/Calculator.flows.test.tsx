import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { answer, calculator, openCalculator, press, shownValue } from '@/test/calculatorPage'
import {
  problem,
  result,
  type ErrorCode,
  type OperationPath,
  type OperationResponse,
} from '@/test/server'

const typeDivision = ['1', '2', '9', 'Decimal point', '9', '9', 'Divide', '4']
const division = { a: '129.99', b: '4' }

const inputErrors: [ErrorCode, OperationPath, string[], string][] = [
  ['division_by_zero', '/api/v1/divide', ['8', 'Divide', '0', 'Equals'], "Can't divide by zero"],
  [
    'negative_square_root',
    '/api/v1/sqrt',
    ['4', 'Change sign', 'Square root'],
    "Can't take the root of a negative number",
  ],
  [
    'invalid_exponent',
    '/api/v1/power',
    ['2', 'Power', '1', 'Decimal point', '5', 'Equals'],
    'Exponent must be a whole number, −1000 to 1000',
  ],
  [
    'result_out_of_range',
    '/api/v1/multiply',
    ['9', 'Multiply', '9', 'Equals'],
    'Result is out of range',
  ],
  ['invalid_operand', '/api/v1/add', ['1', 'Add', '1', 'Equals'], "That number can't be used"],
]

async function showsValue(value: string) {
  await waitFor(() => {
    expect(shownValue()).toBe(value)
  })
}

describe('calculations', () => {
  it('a binary calculation shows the pending expression, then the answer of the API', async () => {
    const requests = answer('/api/v1/divide', () => result('32.4975'))
    const user = openCalculator()

    await press(user, ...typeDivision)
    expect(calculator()).toHaveTextContent('129.99 ÷')
    expect(shownValue()).toBe('4')

    await press(user, 'Equals')
    await showsValue('32.4975')
    expect(calculator()).toHaveTextContent('129.99 ÷ 4 =')
    expect(requests).toEqual([division])
  })

  it('chaining evaluates the pending pair first and continues from its result', async () => {
    const sums = answer('/api/v1/add', () => result('5'))
    const products = answer('/api/v1/multiply', () => result('20'))
    const user = openCalculator()

    await press(user, '2', 'Add', '3', 'Multiply')
    await showsValue('5')
    expect(calculator()).toHaveTextContent('5 ×')

    await press(user, '4', 'Equals')
    await showsValue('20')
    expect(sums).toEqual([{ a: '2', b: '3' }])
    expect(products).toEqual([{ a: '5', b: '4' }])
  })

  it('a unary operation acts on the current value at once', async () => {
    const roots = answer('/api/v1/sqrt', () => result('4'))
    const user = openCalculator()

    await press(user, '1', '6', 'Square root')

    await showsValue('4')
    expect(calculator()).toHaveTextContent('√16 =')
    expect(roots).toEqual([{ value: '16' }])
  })

  it('percent turns the second operand into a hundredth before equals', async () => {
    const percents = answer('/api/v1/percent', () => result('0.1'))
    const products = answer('/api/v1/multiply', () => result('20'))
    const user = openCalculator()

    await press(user, '2', '0', '0', 'Multiply', '1', '0', 'Percent')
    await showsValue('0.1')
    await press(user, 'Equals')

    await showsValue('20')
    expect(percents).toEqual([{ value: '10' }])
    expect(products).toEqual([{ a: '200', b: '0.1' }])
  })
})

describe('failures', () => {
  it.each(inputErrors)(
    '%s shows inline and leaves the input editable',
    async (code, path, keys, message) => {
      answer(path, () => problem(code))
      const user = openCalculator()

      await press(user, ...keys)

      const alert = await within(calculator()).findByRole('alert')
      expect(alert).toHaveTextContent(message)
      expect(alert.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Retry|Reload/ })).not.toBeInTheDocument()

      await press(user, '7')
      expect(shownValue()).toBe('7')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    },
  )

  it('the inline message replaces the expression line', async () => {
    answer('/api/v1/divide', () => problem('division_by_zero'))
    const user = openCalculator()

    await press(user, '8', 'Divide', '0', 'Equals')

    await screen.findByRole('alert')
    expect(calculator()).not.toHaveTextContent('8 ÷')
  })

  it('an unexpected failure leaves the input alone and Retry repeats the request', async () => {
    let healthy = false
    const requests = answer('/api/v1/divide', () =>
      healthy ? result('32.4975') : problem('internal_error'),
    )
    const user = openCalculator()

    await press(user, ...typeDivision, 'Equals')
    const retry = await screen.findByRole('button', { name: 'Retry' })
    expect(screen.getByText('The calculation service ran into a problem')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(shownValue()).toBe('4')
    expect(calculator()).toHaveTextContent('129.99 ÷')
    expect(calculator()).not.toHaveTextContent('129.99 ÷ 4 =')

    healthy = true
    await user.click(retry)

    await showsValue('32.4975')
    expect(calculator()).toHaveTextContent('129.99 ÷ 4 =')
    expect(requests).toEqual([division, division])
  })
})

describe('calculating', () => {
  it('locks the keys while waiting and swaps = for the spinner only after 150 ms', async () => {
    let respond: (response: OperationResponse) => void = () => undefined
    const requests = answer(
      '/api/v1/add',
      () => new Promise<OperationResponse>((resolve) => (respond = resolve)),
    )
    const user = openCalculator({ fakeTimers: true })

    await press(user, '2', 'Add', '3', 'Equals')
    expect(screen.getByRole('button', { name: 'Equals' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Calculating' })).not.toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(screen.getByRole('button', { name: 'Calculating' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Equals' })).not.toBeInTheDocument()

    await press(user, '7', 'Clear', 'Calculating')
    await user.keyboard('9{Enter}{Escape}')
    expect(shownValue()).toBe('3')

    respond(result('5'))
    await showsValue('5')
    expect(requests).toEqual([{ a: '2', b: '3' }])
    expect(screen.getByRole('button', { name: 'Equals' })).toBeVisible()
  })

  it('never shows the spinner for a fast answer', async () => {
    answer('/api/v1/add', () => result('5'))
    const user = openCalculator({ fakeTimers: true })

    await press(user, '2', 'Add', '3', 'Equals')
    await showsValue('5')
    await act(() => vi.advanceTimersByTimeAsync(1000))

    expect(screen.queryByRole('button', { name: 'Calculating' })).not.toBeInTheDocument()
  })
})

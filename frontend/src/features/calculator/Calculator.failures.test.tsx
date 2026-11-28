import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { answer, calculator, openCalculator, press, shownValue } from '@/test/calculatorPage'
import { problem, result, type ErrorCode, type OperationPath } from '@/test/server'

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

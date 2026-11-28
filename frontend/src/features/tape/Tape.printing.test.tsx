import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { answer, press } from '@/test/calculatorPage'
import { problem, result, type ErrorCode, type OperationPath } from '@/test/server'
import { activeLines, lineLabels, openApp, print, storeTape, tape, tapeLine } from '@/test/tapePage'

const typeDivision = ['1', '2', '9', 'Decimal point', '9', '9', 'Divide', '4', 'Equals']

const successes: [OperationPath, string[], string, string][] = [
  ['/api/v1/divide', typeDivision, '129.99 ÷ 4', '32.4975'],
  ['/api/v1/sqrt', ['2', 'Square root'], '√2', '1.41421356237309504880'],
  ['/api/v1/percent', ['1', '0', 'Percent'], '10 %', '0.1'],
]

const inputErrors: [ErrorCode, OperationPath, string[], string, string][] = [
  ['division_by_zero', '/api/v1/divide', ['8', 'Divide', '0'], '8 ÷ 0', "Can't divide by zero"],
  [
    'result_out_of_range',
    '/api/v1/multiply',
    ['9', 'Multiply', '9'],
    '9 × 9',
    'Result is out of range',
  ],
]

function textOutsideButtons(region: HTMLElement) {
  const copy = region.cloneNode(true) as HTMLElement
  copy.querySelectorAll('button').forEach((button) => {
    button.remove()
  })
  return copy.textContent.trim()
}

describe('printing on the tape', () => {
  it.each(successes)(
    '%s prints the index, the expression and the full result',
    async (path, keys, expression, value) => {
      answer(path, () => result(value))
      const { user } = openApp()

      await print(user, '#01', ...keys)

      expect(tapeLine('#01')).toHaveTextContent(expression)
      expect(
        within(tapeLine('#01')).getByRole('button', { name: `Reuse result ${value}` }),
      ).toHaveTextContent(value)
      expect(lineLabels()).toEqual(['#01'])
    },
  )

  it.each(inputErrors)(
    '%s prints a struck-through line that is not interactive',
    async (code, path, keys, expression, message) => {
      answer(path, () => problem(code))
      const { user } = openApp()

      await print(user, '#01', ...keys, 'Equals')

      const line = within(tapeLine('#01'))
      expect(line.getByText(expression).closest('s, del, .line-through')).not.toBeNull()
      expect(line.getByText(message)).toBeVisible()
      expect(line.queryByRole('button')).not.toBeInTheDocument()
      expect(within(tape()).queryByRole('button', { name: /Reuse result/ })).not.toBeInTheDocument()
    },
  )

  it('chaining prints one numbered line per calculation and marks the newest result as active', async () => {
    answer('/api/v1/add', () => result('5'))
    answer('/api/v1/multiply', () => result('20'))
    const { user } = openApp()

    await print(user, '#01', '2', 'Add', '3', 'Multiply')
    expect(activeLines()).toEqual(['#01'])
    await print(user, '#02', '4', 'Equals')

    expect(tapeLine('#01')).toHaveTextContent('2 + 3')
    expect(tapeLine('#02')).toHaveTextContent('5 × 4')
    expect(lineLabels()).toEqual(['#01', '#02'])
    expect(activeLines()).toEqual(['#02'])
  })

  it('keeps the newest successful result active when the newest line failed', () => {
    storeTape()
    openApp()

    expect(activeLines()).toEqual(['#03'])
  })

  it('pads the index to two digits', () => {
    storeTape(Array.from({ length: 10 }, () => ({ expression: '2 + 3', result: '5' })))
    openApp()

    expect(lineLabels().slice(-2)).toEqual(['#09', '#10'])
  })

  it('an unexpected failure prints nothing', async () => {
    answer('/api/v1/divide', () => problem('internal_error'))
    const { user } = openApp()

    await press(user, ...typeDivision)

    expect(await screen.findByText('The calculation service ran into a problem')).toBeVisible()
    expect(lineLabels()).toEqual([])
  })

  it('the empty tape is blank paper with no text', () => {
    openApp()

    expect(within(tape()).queryAllByRole('listitem')).toHaveLength(0)
    expect(textOutsideButtons(tape())).toBe('')
  })

  it('scrolls to the newest line after a calculation', async () => {
    storeTape()
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(900)
    const shown = vi.spyOn(Element.prototype, 'scrollIntoView')
    answer('/api/v1/add', () => result('5'))
    const { user } = openApp()

    await print(user, '#05', '2', 'Add', '3', 'Equals')

    await waitFor(() => {
      const atTheEnd = [...tape().querySelectorAll('*')].some((part) => part.scrollTop === 900)
      const newestShown = shown.mock.contexts.some(
        (line) => line instanceof Element && line.textContent.includes('#05'),
      )
      expect(atTheEnd || newestShown).toBe(true)
    })
  })
})

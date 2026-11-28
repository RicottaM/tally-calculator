import { waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { answer, calculator, press, shownValue } from '@/test/calculatorPage'
import { result, type OperationResponse } from '@/test/server'
import { activeLines, openApp, reuseButton, storeTape } from '@/test/tapePage'

const rootOfTwo = '1.4142135623730950488'

const browsing: [string, string, string][] = [
  ['{ArrowUp}', '1.5', '#03'],
  ['{ArrowUp}', '5', '#01'],
  ['{ArrowUp}', '5', '#01'],
  ['{ArrowDown}', '1.5', '#03'],
  ['{ArrowDown}', '42', '#03'],
  ['{ArrowDown}', '42', '#03'],
]

describe('reusing a result', () => {
  it('a click puts the full result into the display and keeps the pending operator', async () => {
    storeTape([{ expression: '√2', result: rootOfTwo }])
    const products = answer('/api/v1/multiply', () => result('9.9'))
    const { user } = openApp()

    await press(user, '7', 'Multiply')
    await user.click(reuseButton(rootOfTwo))

    expect(shownValue()).toMatch(/^1\.4142/)
    expect(calculator()).toHaveTextContent('7 ×')

    await press(user, 'Equals')
    await waitFor(() => {
      expect(products).toEqual([{ a: '7', b: rootOfTwo }])
    })
  })

  it('a reused result replaces what was being typed', async () => {
    storeTape()
    const { user } = openApp()

    await press(user, '4', '2')
    await user.click(reuseButton('5'))
    expect(shownValue()).toBe('5')

    await press(user, '7')
    expect(shownValue()).toBe('7')
  })
})

describe('browsing with the arrow keys', () => {
  it('walks through the successful results, skips failed lines and restores the typed value', async () => {
    storeTape()
    const { user } = openApp()
    await press(user, '4', '2')

    for (const [key, value, active] of browsing) {
      await user.keyboard(key)
      expect([key, shownValue(), activeLines()]).toEqual([key, value, [active]])
    }
  })

  it('restores the typed number so that it can still be edited', async () => {
    storeTape()
    const { user } = openApp()
    await press(user, '4', '2')

    await user.keyboard('{ArrowUp}{ArrowDown}')
    await press(user, '7')

    expect(shownValue()).toBe('427')
  })

  it('ignores the arrows while a calculation is running', async () => {
    storeTape()
    let respond: (response: OperationResponse) => void = () => undefined
    answer('/api/v1/add', () => new Promise<OperationResponse>((resolve) => (respond = resolve)))
    const { user } = openApp()
    await press(user, '2', 'Add', '3', 'Equals')

    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(activeLines()).toEqual(['#03'])

    respond(result('5'))
    await waitFor(() => {
      expect(shownValue()).toBe('5')
    })
  })

  it('scrolls the selected line into view', async () => {
    storeTape()
    const shown = vi.spyOn(Element.prototype, 'scrollIntoView')
    const { user } = openApp()

    await user.keyboard('{ArrowUp}{ArrowUp}')

    const selected = shown.mock.contexts.at(-1)
    expect(selected).toHaveTextContent('#01')
    expect(selected).not.toHaveTextContent('#03')
  })

  it('a browsed result becomes the operand of the pending operator', async () => {
    storeTape()
    const products = answer('/api/v1/multiply', () => result('10.5'))
    const { user } = openApp()

    await press(user, '7', 'Multiply')
    await user.keyboard('{ArrowUp}')
    await press(user, 'Equals')

    await waitFor(() => {
      expect(products).toEqual([{ a: '7', b: '1.5' }])
    })
  })

  it('does nothing on an empty tape', async () => {
    const { user } = openApp()
    await press(user, '4', '2')

    await user.keyboard('{ArrowUp}{ArrowDown}')

    expect(shownValue()).toBe('42')
  })
})

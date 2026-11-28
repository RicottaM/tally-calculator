import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { TAPE_STORAGE_KEY } from '@/consts/storage'
import { answer, press, shownValue } from '@/test/calculatorPage'
import { problem, result } from '@/test/server'
import {
  lineLabels,
  openApp,
  print,
  reuseButton,
  storedLines,
  storedTape,
  storeTape,
  tapeLine,
} from '@/test/tapePage'

const sum = { expression: '2 + 3', result: '5' }
const failure = { expression: '8 ÷ 0', error: 'division_by_zero' }
const typeSum = ['2', 'Add', '3', 'Equals']

const keepers: [string, (user: UserEvent) => Promise<void>][] = [
  ['AC', (user) => press(user, 'Clear')],
  ['Escape', (user) => user.keyboard('{Escape}')],
]

const rejected: [string, string][] = [
  ['text that is not JSON', '{"version": 1, "lines": ['],
  ['another type of value', JSON.stringify('tape')],
  ['an outdated version', JSON.stringify({ version: 0, lines: [sum] })],
  ['the lines without a version', JSON.stringify([sum])],
  ['a result that is not a string', JSON.stringify({ version: 1, lines: [{ ...sum, result: 5 }] })],
  [
    'a result that is not a canonical decimal',
    JSON.stringify({ version: 1, lines: [{ ...sum, result: '05' }] }),
  ],
  [
    'a result longer than a decimal can be',
    JSON.stringify({ version: 1, lines: [{ ...sum, result: '1'.repeat(43) }] }),
  ],
  [
    'an expression longer than the app prints',
    JSON.stringify({ version: 1, lines: [{ ...sum, expression: '1'.repeat(121) }] }),
  ],
  ['an unknown error code', JSON.stringify({ version: 1, lines: [{ ...failure, error: 'nope' }] })],
  ['a line with no outcome', JSON.stringify({ version: 1, lines: [sum, { expression: '1 + 1' }] })],
]

function clearTape() {
  return screen.getByRole('button', { name: 'Clear tape' })
}

async function printsFromOne(user: UserEvent) {
  answer('/api/v1/add', () => result('5'))
  await print(user, '#01', ...typeSum)
  expect(lineLabels()).toEqual(['#01'])
}

describe('clearing the tape', () => {
  it('"Clear tape" removes every line for good and restarts the numbering', async () => {
    storeTape()
    const first = openApp()
    expect(clearTape().querySelector('svg[aria-hidden="true"]')).toBeInTheDocument()

    await first.user.click(clearTape())
    await waitFor(() => {
      expect(lineLabels()).toEqual([])
    })
    first.unmount()

    const { user } = openApp()
    expect(lineLabels()).toEqual([])
    await printsFromOne(user)
  })

  it.each(keepers)('%s clears the input and never the tape', async (_, clearInput) => {
    storeTape()
    const { user } = openApp()
    await press(user, '4', '2')

    await clearInput(user)

    expect(shownValue()).toBe('0')
    expect(lineLabels()).toEqual(['#01', '#02', '#03', '#04'])
  })
})

describe('keeping the tape', () => {
  it('saves every line and restores the tape after a reload', async () => {
    answer('/api/v1/add', () => result('5'))
    answer('/api/v1/divide', () => problem('division_by_zero'))
    const first = openApp()
    await print(first.user, '#01', ...typeSum)
    await print(first.user, '#02', '8', 'Divide', '0', 'Equals')

    expect(storedTape()).toEqual({ version: 1, lines: [sum, failure] })
    first.unmount()

    const { user } = openApp()
    expect(reuseButton('5')).toBeVisible()
    expect(within(tapeLine('#02')).getByText("Can't divide by zero")).toBeVisible()
    await print(user, '#03', ...typeSum)
    expect(lineLabels()).toEqual(['#01', '#02', '#03'])
  })

  it.each(rejected)('starts with an empty tape when storage holds %s', async (_, stored) => {
    localStorage.setItem(TAPE_STORAGE_KEY, stored)

    const { user } = openApp()

    expect(lineLabels()).toEqual([])
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    await printsFromOne(user)
  })

  it('works without storage', async () => {
    storeTape(storedLines)
    const unavailable = () => {
      throw new DOMException('storage is unavailable', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(unavailable)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(unavailable)

    const { user } = openApp()

    expect(lineLabels()).toEqual([])
    await printsFromOne(user)
  })
})

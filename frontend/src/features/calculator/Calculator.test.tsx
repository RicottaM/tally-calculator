import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  answer,
  calculator,
  liveRegions,
  openCalculator,
  press,
  shownValue,
} from '@/test/calculatorPage'
import { result } from '@/test/server'

const keypad: [string, string | null][] = [
  ['Clear', 'AC'],
  ['Delete last digit', null],
  ['Square root', '√x'],
  ['Power', null],
  ['7', '7'],
  ['8', '8'],
  ['9', '9'],
  ['Divide', '÷'],
  ['4', '4'],
  ['5', '5'],
  ['6', '6'],
  ['Multiply', '×'],
  ['1', '1'],
  ['2', '2'],
  ['3', '3'],
  ['Subtract', '−'],
  ['Change sign', '±'],
  ['0', '0'],
  ['Decimal point', '.'],
  ['Add', '+'],
  ['Percent', '%'],
  ['Equals', '='],
]
const visualOrder = [...keypad.map(([name]) => name), 'Keyboard shortcuts']

function buttons() {
  return within(calculator()).getAllByRole('button')
}

describe('keypad', () => {
  it('lays out the keys of DESIGN.md in grid order, each a real button', () => {
    openCalculator()

    expect(buttons().map((button) => button.tagName)).toEqual(visualOrder.map(() => 'BUTTON'))
    expect(buttons().slice(0, keypad.length)).toEqual(
      keypad.map(([name]) => screen.getByRole('button', { name })),
    )
    expect(buttons().at(-1)).toBe(screen.getByRole('button', { name: 'Keyboard shortcuts' }))
  })

  it.each(keypad.filter(([, label]) => label !== null))('the %s key shows %s', (name, label) => {
    openCalculator()

    expect(screen.getByRole('button', { name }).textContent.trim()).toBe(label)
  })

  it('follows the visual order with Tab', async () => {
    const user = openCalculator()

    for (const name of visualOrder) {
      await user.tab()
      expect(screen.getByRole('button', { name })).toHaveFocus()
    }
  })
})

describe('display', () => {
  it('announces the value politely through one live region, starting at 0', () => {
    openCalculator()

    expect(liveRegions()).toHaveLength(1)
    expect(shownValue()).toBe('0')
  })

  it('shows the typographic minus and caps the input at twelve digits', async () => {
    const user = openCalculator()

    await press(user, '4', 'Change sign')
    expect(shownValue()).toBe('−4')

    await user.keyboard('123456789012345')
    expect(shownValue()).toBe('−412345678901')
  })

  it('shortens a long result on screen and still sends it in full', async () => {
    answer('/api/v1/divide', () => result('0.33333333333333333333'))
    const sums = answer('/api/v1/add', () => result('1.33333333333333333333'))
    const user = openCalculator()

    await press(user, '1', 'Divide', '3', 'Equals')
    await waitFor(() => {
      expect(shownValue()).toBe('0.33333333333')
    })
    await press(user, 'Add', '1', 'Equals')

    await waitFor(() => {
      expect(sums).toEqual([{ a: '0.33333333333333333333', b: '1' }])
    })
  })
})

describe('keyboard', () => {
  it('types anywhere on the page without clicking first', async () => {
    const user = openCalculator()

    await user.keyboard('1,5')
    expect(shownValue()).toBe('1.5')

    await user.keyboard('{Backspace}')
    expect(shownValue()).toBe('1.')

    await user.keyboard('{Escape}')
    expect(shownValue()).toBe('0')
  })

  it.each(['=', '{Enter}'])('multiplies with x and evaluates with %s', async (equals) => {
    const requests = answer('/api/v1/multiply', () => result('6'))
    const user = openCalculator()

    await user.keyboard(`2x3${equals}`)

    await waitFor(() => {
      expect(shownValue()).toBe('6')
    })
    expect(requests).toEqual([{ a: '2', b: '3' }])
  })

  it('evaluates on Enter instead of pressing the focused key again', async () => {
    const requests = answer('/api/v1/add', () => result('5'))
    const user = openCalculator()

    await press(user, '2', 'Add', '3')
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(shownValue()).toBe('5')
    })
    expect(requests).toEqual([{ a: '2', b: '3' }])
  })

  it.each(['Control', 'Meta', 'Alt'])('ignores keys pressed with %s', async (modifier) => {
    const user = openCalculator()

    await user.keyboard(`{${modifier}>}7{/${modifier}}`)

    expect(shownValue()).toBe('0')
  })
})

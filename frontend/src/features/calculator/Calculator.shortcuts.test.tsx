import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { openCalculator, shownValue } from '@/test/calculatorPage'

const entries = [
  '0–9 digits',
  '. , decimal point',
  '+ add',
  '- subtract',
  '* multiply',
  '/ divide',
  '^ power',
  '% percent',
  'Enter equals',
  'Backspace delete digit',
  'Esc clear all',
  '↑ ↓ browse results',
]

const closers: [string, (user: UserEvent) => Promise<void>][] = [
  ['Escape', (user) => user.keyboard('{Escape}')],
  ['a click outside', (user) => user.click(document.body)],
  ['the button again', (user) => user.click(shortcutsButton())],
]

function shortcutsButton() {
  return screen.getByRole('button', { name: 'Keyboard shortcuts' })
}

function popover() {
  return screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })
}

function withoutSpaces(text: string) {
  return text.replace(/\s/g, '')
}

describe('keyboard shortcuts popover', () => {
  it('opens from the button and lists the twelve shortcuts in order', async () => {
    const user = openCalculator()
    expect(shortcutsButton()).toHaveAttribute('aria-expanded', 'false')
    expect(popover()).not.toBeInTheDocument()

    await user.click(shortcutsButton())

    expect(shortcutsButton()).toHaveAttribute('aria-expanded', 'true')
    const listed = within(await screen.findByRole('dialog', { name: 'Keyboard shortcuts' }))
      .getAllByRole('listitem')
      .map((entry) => withoutSpaces(entry.textContent))
    expect(listed).toEqual(entries.map(withoutSpaces))
  })

  it.each(closers)('closes on %s and returns focus to the button', async (_, close) => {
    const user = openCalculator()
    await user.click(shortcutsButton())
    await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })

    await close(user)

    expect(popover()).not.toBeInTheDocument()
    expect(shortcutsButton()).toHaveAttribute('aria-expanded', 'false')
    expect(shortcutsButton()).toHaveFocus()
  })

  it('Escape closes the open popover instead of clearing the calculator', async () => {
    const user = openCalculator()
    await user.keyboard('12')
    await user.click(shortcutsButton())

    await user.keyboard('{Escape}')
    expect(popover()).not.toBeInTheDocument()
    expect(shownValue()).toBe('12')

    await user.keyboard('{Escape}')
    expect(shownValue()).toBe('0')
  })
})

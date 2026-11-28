import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'

import { App } from '@/App'
import { TAPE_STORAGE_KEY } from '@/consts/storage'

import { press } from './calculatorPage'

export const storedLines = [
  { expression: '2 + 3', result: '5' },
  { expression: '8 ÷ 0', error: 'division_by_zero' },
  { expression: '√2.25', result: '1.5' },
  { expression: '9 × 9', error: 'result_out_of_range' },
]

export function storeTape(lines: unknown = storedLines) {
  localStorage.setItem(TAPE_STORAGE_KEY, JSON.stringify({ version: 1, lines }))
}

export function storedTape(): unknown {
  return JSON.parse(localStorage.getItem(TAPE_STORAGE_KEY) ?? 'null')
}

export function openApp() {
  const user = userEvent.setup()
  const { unmount } = render(<App />)
  return { user, unmount }
}

export function tape() {
  return screen.getByRole('region', { name: 'Tape' })
}

export function labelsInOrder(container: HTMLElement) {
  return within(container)
    .queryAllByText(/^#\d+$/)
    .map((label) => label.textContent)
}

export function lineLabels(container: HTMLElement = tape()) {
  return [...new Set(labelsInOrder(container))].sort()
}

export function tapeLine(label: string, container: HTMLElement = tape()) {
  const line = within(container)
    .queryAllByRole('listitem')
    .find((item) => within(item).queryByText(label))
  if (!line) throw new Error(`the tape has no line ${label}`)
  return line
}

export function activeLines(container: HTMLElement = tape()) {
  return lineLabels(container).filter(
    (label) => tapeLine(label, container).querySelector('.text-paper-accent') !== null,
  )
}

export function reuseButton(value: string, container: HTMLElement = tape()) {
  const [button] = within(container).getAllByRole('button', { name: `Reuse result ${value}` })
  if (!button) throw new Error(`no line offers to reuse ${value}`)
  return button
}

export async function print(user: UserEvent, label: string, ...keys: string[]) {
  await press(user, ...keys)
  await within(tape()).findAllByText(label)
}

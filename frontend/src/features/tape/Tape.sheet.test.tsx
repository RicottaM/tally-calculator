import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { labelsInOrder, openApp, reuseButton, storeTape, storedTape, tape } from '@/test/tapePage'

const closers: [string, (user: UserEvent) => Promise<void>][] = [
  ['Escape', (user) => user.keyboard('{Escape}')],
  ['its close control', (user) => user.click(screen.getByRole('button', { name: 'Close' }))],
]

function allLines() {
  return screen.getByRole('button', { name: 'All 4 lines' })
}

function sheet() {
  return screen.queryByRole('dialog', { name: 'Tape' })
}

async function openSheet() {
  storeTape()
  const { user } = openApp()
  const opener = allLines()
  await user.click(opener)
  return { user, opener, sheet: await screen.findByRole('dialog', { name: 'Tape' }) }
}

describe('the tape sheet on phones', () => {
  it('"All N lines" counts every line and opens the full tape, oldest line first', async () => {
    const { sheet } = await openSheet()

    expect(labelsInOrder(sheet)).toEqual(['#01', '#02', '#03', '#04'])
    expect(reuseButton('5', sheet)).toBeVisible()
    expect(reuseButton('1.5', sheet)).toBeVisible()
    expect(within(sheet).getByText("Can't divide by zero")).toBeVisible()
    expect(within(sheet).getByRole('button', { name: 'Clear tape' })).toBeVisible()
  })

  it('is closed until asked for', () => {
    storeTape()
    openApp()

    expect(allLines()).toBeVisible()
    expect(sheet()).not.toBeInTheDocument()
  })

  it.each(closers)(
    'traps focus, closes on %s and returns focus to the button',
    async (_, close) => {
      const { user, opener, sheet: opened } = await openSheet()

      for (const stop of [1, 2, 3, 4, 5, 6, 7, 8]) {
        await user.tab()
        expect([stop, opened.contains(document.activeElement)]).toEqual([stop, true])
      }

      await close(user)

      await waitFor(() => {
        expect(sheet()).not.toBeInTheDocument()
      })
      expect(opener).toHaveFocus()
    },
  )

  it('"Clear tape" in the sheet removes every line', async () => {
    const { user, sheet: opened } = await openSheet()

    await user.click(within(opened).getByRole('button', { name: 'Clear tape' }))

    await waitFor(() => {
      expect(screen.queryAllByText(/^#\d+$/)).toHaveLength(0)
    })
    expect(storedTape()).toEqual({ version: 1, lines: [] })
  })

  it('closes after "Clear tape" and leaves focus on the tape', async () => {
    const { user, sheet: opened } = await openSheet()

    await user.click(within(opened).getByRole('button', { name: 'Clear tape' }))

    await waitFor(() => {
      expect(sheet()).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(tape()).toHaveFocus()
    })
  })

  it('counts a single line in the singular', () => {
    storeTape([{ expression: '2 + 3', result: '5' }])
    openApp()

    expect(screen.getByRole('button', { name: '1 line' })).toBeVisible()
  })
})

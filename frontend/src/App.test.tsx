import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import indexHtml from '../index.html?raw'
import { App } from './App'
import { setColorScheme, type ColorScheme } from './test/colorScheme'

const THEME_STORAGE_KEY = 'tally.theme'

const schemes: [ColorScheme, string][] = [
  ['light', 'Switch to dark theme'],
  ['dark', 'Switch to light theme'],
]

function activeTheme() {
  return document.documentElement.getAttribute('data-theme')
}

function runInlineHeadScripts() {
  const page = new DOMParser().parseFromString(indexHtml, 'text/html')
  const scripts = [...page.head.querySelectorAll('script:not([src])')]
  for (const { textContent } of scripts) {
    const script = document.createElement('script')
    script.textContent = textContent
    document.head.append(script)
    script.remove()
  }
  return scripts.length
}

async function chooseDarkThenLeave() {
  const { unmount } = render(<App />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Switch to dark theme' }))
  unmount()
  document.documentElement.removeAttribute('data-theme')
}

describe('page shell', () => {
  it.each(schemes)('shows the wordmark and the theme toggle in the %s theme', (scheme, toggle) => {
    setColorScheme(scheme)
    render(<App />)

    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('heading', { level: 1, name: 'Tally' })).toBeVisible()
    expect(header.getByRole('button', { name: toggle })).toBeVisible()
    expect(screen.getByRole('main')).toBeVisible()
  })

  it('reaches the theme toggle with the keyboard', async () => {
    render(<App />)

    await userEvent.setup().tab()

    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toHaveFocus()
  })
})

describe('theme', () => {
  it.each(schemes)('follows a %s system preference on the first visit', (scheme, toggle) => {
    setColorScheme(scheme)
    render(<App />)

    expect(activeTheme()).toBe(scheme)
    expect(screen.getByRole('button', { name: toggle })).toBeVisible()
  })

  it('lets the toggle override the system preference in both directions', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(activeTheme()).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(activeTheme()).toBe('light')
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
  })

  it('keeps the chosen theme after a reload', async () => {
    await chooseDarkThenLeave()

    render(<App />)

    expect(activeTheme()).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
  })

  it('ignores a stored theme that is not valid', () => {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify('sepia'))
    setColorScheme('dark')

    render(<App />)

    expect(activeTheme()).toBe('dark')
  })

  it('applies the stored choice before the app renders, so there is no flash', async () => {
    await chooseDarkThenLeave()

    expect(runInlineHeadScripts()).toBeGreaterThan(0)
    expect(activeTheme()).toBe('dark')
  })

  it.each(schemes)('applies a %s system preference before the app renders', (scheme) => {
    setColorScheme(scheme)

    expect(runInlineHeadScripts()).toBeGreaterThan(0)
    expect(activeTheme()).toBe(scheme)
  })
})

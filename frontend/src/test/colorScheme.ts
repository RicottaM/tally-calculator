import { vi } from 'vitest'

export type ColorScheme = 'light' | 'dark'

export function setColorScheme(scheme: ColorScheme) {
  const matchMedia = (query: string) => ({
    matches: query.includes(`prefers-color-scheme: ${scheme}`),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  })
}

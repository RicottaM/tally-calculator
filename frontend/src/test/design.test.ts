import { describe, expect, it } from 'vitest'

import indexHtml from '../../index.html?raw'

const css = Object.values(
  import.meta.glob<string>('../**/*.css', { query: '?raw', import: 'default', eager: true }),
).join('\n')
const sources = import.meta.glob<string>(
  ['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../test/**', '!../api/schema/contract.d.ts'],
  { query: '?raw', import: 'default', eager: true },
)
const everything = [indexHtml, css, ...Object.values(sources)].join('\n')

const tokens: [string, string, string][] = [
  ['bg', '#ECEEEA', '#101312'],
  ['text', '#15181A', '#F1F3EF'],
  ['text-muted', '#5B625C', '#A3ABA4'],
  ['border', '#CDD2CA', '#3A413D'],
  ['rule', '#C4C9C1', '#3A413D'],
  ['key-digit-bg', '#FFFFFF', '#1C201E'],
  ['key-digit-border', '#D5D9D2', '#2A302D'],
  ['key-fn-bg', '#DDE1DA', '#2A302D'],
  ['key-op-bg', '#15181A', '#F1F3EF'],
  ['key-op-text', '#FFFFFF', '#101312'],
  ['accent', '#2B3FE0', '#8E9BFF'],
  ['accent-text', '#FFFFFF', '#0B0E1F'],
  ['paper', '#FFFFFF', '#E9E6DC'],
  ['paper-text', '#15181A', '#15181A'],
  ['paper-muted', '#666C66', '#5A5F58'],
  ['paper-divider', '#D5D9D2', '#C2BFB3'],
  ['paper-accent', '#2B3FE0', '#2B3FE0'],
  ['paper-hover', '#F1F3EF', '#DEDBD0'],
  ['slot', '#15181A', '#3A413D'],
  ['error', '#B93A0B', '#FF9B73'],
  ['error-on-paper', '#B93A0B', '#B93A0B'],
  ['toast-bg', '#B93A0B', '#B93A0B'],
  ['toast-text', '#FFFFFF', '#FFFFFF'],
  ['logo-accent', '#8E9BFF', '#2B3FE0'],
]

const contrastPairs: [string, string, number][] = [
  ['text', 'bg', 4.5],
  ['text-muted', 'bg', 4.5],
  ['error', 'bg', 4.5],
  ['accent', 'bg', 3],
  ['text', 'key-digit-bg', 4.5],
  ['text', 'key-fn-bg', 4.5],
  ['key-op-text', 'key-op-bg', 4.5],
  ['accent-text', 'accent', 4.5],
  ['paper-text', 'paper', 4.5],
  ['paper-muted', 'paper', 4.5],
  ['paper-accent', 'paper', 4.5],
  ['error-on-paper', 'paper', 4.5],
  ['paper-text', 'paper-hover', 4.5],
  ['paper-muted', 'paper-hover', 4.5],
  ['paper-accent', 'paper-hover', 4.5],
  ['toast-text', 'toast-bg', 4.5],
  ['logo-accent', 'key-op-bg', 3],
]

const fontFiles = ['mono', 'sans'].flatMap((family) =>
  [400, 500, 600].map((weight) => `@fontsource/ibm-plex-${family}/${String(weight)}.css`),
)

type Declarations = Map<string, string>

function blocks() {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return [...withoutComments.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(
    ([, selector = '', body = '']) => ({ selector: selector.trim(), body }),
  )
}

function customProperties(matches: (selector: string) => boolean): Declarations {
  const found: Declarations = new Map()
  for (const { selector, body } of blocks()) {
    if (!matches(selector)) continue
    for (const [, name = '', value = ''] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)) {
      found.set(name, value.trim().toUpperCase())
    }
  }
  return found
}

function everyPart(selector: string, matches: (part: string) => boolean) {
  return selector.split(',').every((part) => matches(part.trim()))
}

const light = customProperties((selector) =>
  everyPart(selector, (part) => part === ':root' || /data-theme=["']?light/.test(part)),
)
const dark = customProperties((selector) =>
  everyPart(selector, (part) => /data-theme=["']?dark/.test(part) && !part.includes(':not(')),
)
const tailwindTheme = customProperties((selector) => selector.startsWith('@theme'))

function valueOf(token: string, theme: 'light' | 'dark') {
  const own = (declarations: Declarations) =>
    declarations.get(token) ?? declarations.get(`color-${token}`)
  return (theme === 'dark' ? own(dark) : undefined) ?? own(light) ?? ''
}

function luminance(hex: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(foreground: string, background: string) {
  const [lighter = 0, darker = 0] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  )
  return (lighter + 0.05) / (darker + 0.05)
}

describe('design tokens', () => {
  it.each(tokens)(
    '%s is a custom property with the DESIGN.md values per theme',
    (token, ...hex) => {
      expect([valueOf(token, 'light'), valueOf(token, 'dark')]).toEqual(hex)
    },
  )

  it.each(tokens)('%s is mapped into the Tailwind theme as a color', (token) => {
    expect([...tailwindTheme.keys()]).toContain(`color-${token}`)
  })

  it.each(contrastPairs)('%s on %s meets WCAG AA (%s:1) in both themes', (text, surface, ratio) => {
    for (const theme of ['light', 'dark'] as const) {
      const pair = [valueOf(text, theme), valueOf(surface, theme)] as const
      expect(pair.join(' on ')).toMatch(/^#[0-9A-F]{6} on #[0-9A-F]{6}$/)
      expect(contrast(...pair)).toBeGreaterThanOrEqual(ratio)
    }
  })

  it('keeps raw hex values out of components', () => {
    const hex = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i
    const offenders = Object.entries(sources)
      .filter(([, source]) => hex.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})

describe('fonts and origins', () => {
  it.each(fontFiles)('self-hosts %s', (file) => {
    expect(everything).toContain(file)
  })

  it.each(['IBM Plex Mono', 'IBM Plex Sans'])('maps %s into the Tailwind theme', (family) => {
    const fonts = [tailwindTheme.get('font-mono'), tailwindTheme.get('font-sans')].join(' ')
    expect(fonts).toContain(family.toUpperCase())
  })

  it('references no third-party origin', () => {
    const origins = [...everything.matchAll(/https?:\/\/[^\s"'`)<>]+/g)].map(([url]) => url)

    expect(origins.filter((url) => !url.startsWith('http://www.w3.org/'))).toEqual([])
  })
})

describe('global rules', () => {
  it('draws the focus ring on :focus-visible only', () => {
    const ring = /outline:\s*3px solid var\(--(?:color-)?accent\)/
    const withRing = blocks().filter(({ body }) => ring.test(body))

    expect(withRing.length).toBeGreaterThan(0)
    for (const { selector, body } of withRing) {
      expect(selector).toContain(':focus-visible')
      expect(body).toMatch(/outline-offset:\s*2px/)
    }
  })

  it('keeps the global focus ring in the base layer so a component can override it', () => {
    expect(css).toMatch(/@layer base\s*\{\s*:focus-visible\s*\{/)
  })

  it('never sizes anything with vh', () => {
    expect(everything).not.toMatch(/\d(?:vh|svh|lvh)\b|\b(?:min-)?h-screen\b/)
  })
})

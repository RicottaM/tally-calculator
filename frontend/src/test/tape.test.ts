import { describe, expect, it } from 'vitest'

import { en } from '@/i18n/translations/en'

const tapeFiles = import.meta.glob<string>(
  ['../features/tape/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
)
const allFiles = import.meta.glob<string>(
  ['../**/*.{ts,tsx,css}', '!**/*.test.{ts,tsx}', '!../test/**'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)
const tapeSource = Object.values(tapeFiles).join('\n')
const allSource = Object.values(allFiles).join('\n')

const copy: [string, RegExp][] = [
  ['Tape', /^Tape$/],
  ['Reuse result', /^Reuse result \S+$/],
  ['Clear tape', /^Clear tape$/],
  ['lines', /^All \S+ lines$/],
  ['Close', /^Close$/],
]

function texts(resource: object): string[] {
  return Object.values(resource).flatMap((value: unknown) => {
    if (typeof value === 'string') return [value]
    return typeof value === 'object' && value !== null ? texts(value) : []
  })
}

const tapeRules: [string, RegExp][] = [
  ['dashed dividers', /\bborder-dashed\b/],
  ['dividers in the divider color', /\bborder-paper-divider\b/],
  ['rows at least 44 px tall on phones', /(?<![:\w-])min-h-(?:11|\[44px\])/],
  ['rows at least 48 px tall from 768 px', /\bmd:min-h-(?:12|\[48px\])/],
  ['the paper color', /\bbg-paper\b/],
  ['the paper text color', /\btext-paper-text\b/],
  ['the muted color for the index and a failed expression', /\btext-paper-muted\b/],
  ['the error color for paper', /\btext-error-on-paper\b/],
  ['the slot color', /\bbg-slot\b/],
  ['a tape that scrolls inside its area', /\boverflow-y-auto\b/],
  ['an area that can shrink instead of growing the page', /\bmin-h-0\b/],
  ['Motion for the animations', /from 'motion\/react'/],
  ['a feed of about 200 ms', /duration:\s*0\.2\b/],
  ['an ease-out feed', /ease:\s*'easeOut'/],
]

const sharedRules: [string, RegExp][] = [
  ['a thin scrollbar', /scrollbar-width:\s*thin/],
  ['no tape animation under prefers-reduced-motion', /useReducedMotion|reducedMotion=/],
]

describe('tape rules jsdom cannot see', () => {
  it('has source files to guard', () => {
    expect(Object.keys(tapeFiles)).not.toHaveLength(0)
  })

  it.each(tapeRules)('the tape has %s', (_, pattern) => {
    expect(tapeSource).toMatch(pattern)
  })

  it.each(sharedRules)('the app has %s', (_, pattern) => {
    expect(allSource).toMatch(pattern)
  })

  it('keeps the paper light in the dark theme by using no dark variant', () => {
    expect(tapeSource).not.toMatch(/\bdark:/)
  })
})

describe('tape copy', () => {
  it.each(copy)('"%s" is a translation', (_, translation) => {
    expect(texts(en).filter((text) => translation.test(text))).toHaveLength(1)
  })

  it.each(copy)('"%s" is never written in the tape feature', (text) => {
    expect(Object.keys(tapeFiles)).not.toHaveLength(0)
    expect(tapeSource).not.toMatch(new RegExp(`['"\`>]\\s*(?:All \\S+ )?${text}\\b`))
  })
})

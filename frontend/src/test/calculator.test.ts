import { describe, expect, it } from 'vitest'

import key from '@/components/ui/Key.tsx?raw'
import shortcuts from '@/features/calculator/components/Shortcuts.tsx?raw'
import globalCss from '@/styles/globals.css?raw'

const sources = import.meta.glob<string>(
  ['../features/calculator/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
)
const arithmetic: [string, RegExp][] = [
  ['Number', /\bNumber\b/],
  ['parseFloat or parseInt', /\bparse(?:Float|Int)\b/],
  ['Math', /\bMath\b/],
  ['BigInt', /\bBigInt\b/],
  ['toFixed or toPrecision', /\.to(?:Fixed|Precision)\b/],
  ['a binary arithmetic operator', /\s(?:\*\*|[-+*/%])=?\s(?!as\b|from\b)/],
  ['an increment or a decrement', /\+\+|--/],
  ['a unary plus', /[=(,:?]\s*\+\s*[\w(]/],
]

const keyClasses = [
  'active:scale-[0.97]',
  'duration-80',
  'motion-reduce:transition-none',
  'motion-reduce:active:scale-100',
]

function withoutStrings(source: string) {
  return source.replace(/'[^'\n]*'|"[^"\n]*"/g, "''")
}

describe('the calculator feature performs no arithmetic', () => {
  it('has source files to guard', () => {
    expect(Object.keys(sources)).not.toHaveLength(0)
  })

  it.each(arithmetic)('never uses %s', (_, pattern) => {
    const offenders = Object.entries(sources)
      .filter(([, source]) => pattern.test(withoutStrings(source)))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})

describe('calculator rules jsdom cannot see', () => {
  it('shows the shortcuts button only with hover and a fine pointer', () => {
    expect(globalCss).toMatch(
      /@custom-variant fine-pointer \(@media \(hover: hover\) and \(pointer: fine\)\)/,
    )
    expect(shortcuts).toMatch(/className="hidden fine-pointer:flex"/)
  })

  it.each(keyClasses)('a key carries %s', (className) => {
    expect(key.split(/[\s"`]/)).toContain(className)
  })
})

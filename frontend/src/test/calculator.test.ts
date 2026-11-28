import { describe, expect, it } from 'vitest'

const sources = import.meta.glob<string>(
  ['../features/calculator/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
)
const css = Object.values(
  import.meta.glob<string>('../**/*.css', { query: '?raw', import: 'default', eager: true }),
)
const styling = [...css, ...Object.values(sources)].join('\n')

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

const designRules: [string, RegExp][] = [
  [
    'shows the shortcuts button only with hover and a fine pointer',
    /\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/,
  ],
  ['scales a pressed key to 0.97', /scale-97\b|scale-\[0?\.97\]|scale(?:\(|:\s*)0?\.97/],
  ['times the key press at 80 ms', /duration-80\b|\b80ms\b/],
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
  it.each(designRules)('%s', (_, pattern) => {
    expect(styling).toMatch(pattern)
  })
})

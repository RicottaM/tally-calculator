import { ESLint } from 'eslint'
import { expect, it } from 'vitest'

import { i18n, type TranslationKey } from './i18n'

type IsTranslationKey<Key extends string> = Key extends TranslationKey ? true : false

const knownKey: IsTranslationKey<'errors.division_by_zero'> = true
const misspelledKey: IsTranslationKey<'errors.division_by_zer'> = false

const literals: [string, string][] = [
  ['text', '<p>Hello</p>'],
  ['an accessible name', '<button aria-label="Close" />'],
]

it('uses English as the only language', () => {
  expect(i18n.language).toBe('en')
  expect(Object.keys(i18n.options.resources ?? {})).toEqual(['en'])
})

it('types translation keys so a misspelled key fails the type check', () => {
  expect([knownKey, misspelledKey]).toEqual([true, false])
  expect(i18n.exists('errors.division_by_zero')).toBe(true)
})

it.each(literals)(
  'lint rejects %s written as a string literal in a component',
  async (_, markup) => {
    const component = `export function App() {\n  return ${markup}\n}\n`

    const [report] = await new ESLint().lintText(component, { filePath: 'src/App.tsx' })

    expect(report?.messages.map((message) => message.ruleId)).toContain('i18next/no-literal-string')
  },
  30_000,
)

/// <reference types="node" />
import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { canonicalDecimal } from './responses'

it('accepts results by the pattern the contract gives for a canonical decimal', () => {
  const contract = readFileSync('../api/openapi.yaml', 'utf8')
  const [, pattern] = /CanonicalDecimal:[\s\S]*?pattern: '([^']+)'/.exec(contract) ?? []

  expect(canonicalDecimal.source).toBe(pattern)
})

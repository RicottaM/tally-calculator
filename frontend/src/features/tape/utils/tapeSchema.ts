import { z } from 'zod'

import { isInlineFailure } from '@/api/errors/failureHandling'
import { canonicalDecimal } from '@/api/schema/responses'

const expression = z.string().max(120)
const printedSchema = z.object({ expression, result: z.string().max(42).regex(canonicalDecimal) })
const failedSchema = z.object({ expression, error: z.string().refine(isInlineFailure) })

const lineSchema = z.union([printedSchema, failedSchema])

export const tapeSchema = z.object({
  version: z.literal(1),
  lines: z.array(lineSchema),
})

export type StoredTape = z.infer<typeof tapeSchema>
export type TapeLine = z.infer<typeof lineSchema>
export type PrintedLine = z.infer<typeof printedSchema>

export const EMPTY_TAPE: StoredTape = { version: 1, lines: [] }

export function isPrinted(line: TapeLine): line is PrintedLine {
  return 'result' in line
}

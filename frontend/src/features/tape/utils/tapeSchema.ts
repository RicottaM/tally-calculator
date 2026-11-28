import { z } from 'zod'

import { isInlineFailure } from '@/api/errors/failureHandling'

const printedSchema = z.object({ expression: z.string(), result: z.string() })
const failedSchema = z.object({ expression: z.string(), error: z.string().refine(isInlineFailure) })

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

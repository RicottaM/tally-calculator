import { z } from 'zod'

import { isErrorCode } from './errorCodes'
import type { components } from './schema'

type Schemas = components['schemas']

export const resultSchema = z.object({
  result: z.string().regex(/^-?\d+(\.\d+)?$/),
}) satisfies z.ZodType<Schemas['Result']>

export const problemSchema = z.object({
  code: z.string().refine(isErrorCode),
}) satisfies z.ZodType<Pick<Schemas['Problem'], 'code'>>

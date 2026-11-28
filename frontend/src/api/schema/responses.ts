import { z } from 'zod'

import { isErrorCode } from '@/api/errors/errorCodes'
import type { components } from './contract'

type Schemas = components['schemas']

export const canonicalDecimal = /^(?!-0$)-?(0|[1-9]\d{0,19})(\.\d{0,19}[1-9])?$/

export const decimalSchema = z.string().max(42).regex(canonicalDecimal)

export const resultSchema = z.object({
  result: decimalSchema,
}) satisfies z.ZodType<Schemas['Result']>

export const problemSchema = z.object({
  code: z.string().refine(isErrorCode),
}) satisfies z.ZodType<Pick<Schemas['Problem'], 'code'>>

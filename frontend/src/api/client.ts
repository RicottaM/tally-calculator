import type { z } from 'zod'

import { ApiError } from '@/api/errors/ApiError'
import { problemSchema, resultSchema } from '@/api/schema/responses'
import type { paths } from '@/api/schema/contract'

type OperationPath = Exclude<keyof paths, '/api/v1/health'>
type Operation = OperationPath extends `/api/v1/${infer Name}` ? Name : never
type OperandsOf<Name extends Operation> =
  paths[`/api/v1/${Name}`]['post']['requestBody']['content']['application/json']

export type CalculationRequest = {
  [Name in Operation]: { operation: Name; operands: OperandsOf<Name> }
}[Operation]

export const REQUEST_TIMEOUT_MS = 10_000

export async function calculate(
  { operation, operands }: CalculationRequest,
  { timeoutMs = REQUEST_TIMEOUT_MS } = {},
): Promise<string> {
  const response = await send(`/api/v1/${operation}`, operands, timeoutMs)
  if (!response.ok) {
    throw new ApiError((await read(response, problemSchema)).code)
  }
  return (await read(response, resultSchema)).result
}

async function send(path: OperationPath, body: unknown, timeoutMs: number) {
  try {
    return await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (failure) {
    throw new ApiError(isTimeout(failure) ? 'timeout' : 'network_error')
  }
}

async function read<Schema extends z.ZodType>(response: Response, schema: Schema) {
  const parsed = schema.safeParse(await response.json().catch(() => undefined))
  if (!parsed.success) {
    throw new ApiError('invalid_response')
  }
  return parsed.data
}

function isTimeout(failure: unknown) {
  return failure instanceof Error && failure.name === 'TimeoutError'
}

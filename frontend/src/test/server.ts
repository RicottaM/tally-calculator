import { http, HttpResponse, type HttpResponseResolver } from 'msw'
import { setupServer } from 'msw/node'

import type { components, paths } from '@/api/schema/contract'

type Schemas = components['schemas']
type Result = Schemas['Result']
type Problem = Schemas['Problem']

export type OperationResponse = HttpResponse<Result | Problem>
export type ErrorCode = Schemas['ErrorCode']
export type OperationPath = Exclude<keyof paths, '/api/v1/health'>
export type OperationBody<Path extends OperationPath> =
  paths[Path]['post']['requestBody']['content']['application/json']

const statusByCode: Record<ErrorCode, number> = {
  not_found: 404,
  method_not_allowed: 405,
  unsupported_media_type: 415,
  payload_too_large: 413,
  malformed_request: 400,
  invalid_operand: 400,
  invalid_exponent: 422,
  division_by_zero: 422,
  negative_square_root: 422,
  result_out_of_range: 422,
  internal_error: 500,
}

export const errorCodes = Object.keys(statusByCode) as ErrorCode[]

export const server = setupServer()

export function mockOperation<Path extends OperationPath>(
  path: Path,
  resolver: HttpResponseResolver<never, OperationBody<Path>, Result | Problem>,
) {
  server.use(http.post(path, resolver))
}

export function result(value: Result['result']) {
  return HttpResponse.json<Result>({ result: value })
}

export function problem(code: ErrorCode) {
  const status = statusByCode[code]
  return HttpResponse.json<Problem>(
    { type: 'about:blank', title: code, status, code, detail: code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

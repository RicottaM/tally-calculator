import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import {
  errorCodes,
  mockOperation,
  problem,
  result,
  server,
  type OperationPath,
} from '@/test/server'
import { ApiError } from '@/api/errors/ApiError'
import { calculate, REQUEST_TIMEOUT_MS, type CalculationRequest } from './client'

const division: CalculationRequest = { operation: 'divide', operands: { a: '129.99', b: '4' } }

const operations: [OperationPath, CalculationRequest, string][] = [
  ['/api/v1/add', { operation: 'add', operands: { a: '0.1', b: '0.2' } }, '0.3'],
  ['/api/v1/subtract', { operation: 'subtract', operands: { a: '1240', b: '310' } }, '930'],
  ['/api/v1/multiply', { operation: 'multiply', operands: { a: '19.99', b: '3' } }, '59.97'],
  ['/api/v1/divide', division, '32.4975'],
  ['/api/v1/power', { operation: 'power', operands: { base: '2', exponent: '10' } }, '1024'],
  ['/api/v1/sqrt', { operation: 'sqrt', operands: { value: '2' } }, '1.4142135623730950488'],
  ['/api/v1/percent', { operation: 'percent', operands: { value: '20' } }, '0.2'],
]

const unexpectedAnswers: [string, () => Response][] = [
  ['a result that is not a string', () => HttpResponse.json({ result: 12 })],
  ['a result that is not a decimal', () => HttpResponse.json({ result: 'abc' })],
  ['a body without a result', () => HttpResponse.json({})],
  ['a success that is not JSON', () => HttpResponse.text('<html></html>')],
  ['an error that is not a problem document', () => HttpResponse.text('', { status: 502 })],
  [
    'a problem with a code outside the contract',
    () => HttpResponse.json({ status: 422, code: 'unheard_of' }, { status: 422 }),
  ],
]

function failureOf(request: Promise<unknown>) {
  return request.then(
    () => undefined,
    (reason: unknown) => reason,
  )
}

describe('calculate', () => {
  it.each(operations)('posts the operands to %s as JSON and returns the result', async (...row) => {
    const [path, request, expected] = row
    const received: { body?: unknown; contentType?: string | null } = {}
    mockOperation(path, async ({ request: sent }) => {
      received.body = await sent.json()
      received.contentType = sent.headers.get('Content-Type')
      return result(expected)
    })

    await expect(calculate(request)).resolves.toBe(expected)
    expect(received.body).toEqual(request.operands)
    expect(received.contentType).toContain('application/json')
  })

  it.each(errorCodes)(
    'turns the contract error %s into an ApiError with that code',
    async (code) => {
      mockOperation('/api/v1/divide', () => problem(code))

      const failure = await failureOf(calculate(division))

      expect(failure).toBeInstanceOf(ApiError)
      expect(failure).toHaveProperty('code', code)
    },
  )

  it('turns a network failure into network_error', async () => {
    mockOperation('/api/v1/divide', () => HttpResponse.error())

    const failure = await failureOf(calculate(division))

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toHaveProperty('code', 'network_error')
  })

  it.each(unexpectedAnswers)('turns %s into invalid_response', async (_, respond) => {
    server.use(http.post('/api/v1/divide', respond))

    const failure = await failureOf(calculate(division))

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toHaveProperty('code', 'invalid_response')
  })

  it('aborts a request that outlives its timeout and reports timeout', async () => {
    let signal: AbortSignal | undefined
    mockOperation('/api/v1/divide', async ({ request }) => {
      signal = request.signal
      await delay('infinite')
      return result('32.4975')
    })

    const failure = await failureOf(calculate(division, { timeoutMs: 20 }))

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toHaveProperty('code', 'timeout')
    await vi.waitFor(() => {
      expect(signal?.aborted).toBe(true)
    })
  })

  it('has a default timeout for every request', () => {
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThan(0)
    expect(REQUEST_TIMEOUT_MS).toBeLessThanOrEqual(30_000)
  })
})

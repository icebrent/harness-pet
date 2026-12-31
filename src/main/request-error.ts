import { requestFailure, type RequestFailure } from '../shared/request-error.js'

export function providerFailure(error: unknown): RequestFailure {
  const message = error instanceof Error ? error.message : ''
  if (/\b(401|403|unauthorized|forbidden|invalid api key)\b/i.test(message)) return 'auth'
  if (/\b(timeout|timed out|ETIMEDOUT)\b/i.test(message)) return 'timeout'
  if (/\b(ECONNREFUSED|ECONNRESET|ENOTFOUND|fetch failed)\b/i.test(message)) return 'connection'
  return 'failed'
}

export class WorkerFailure extends Error {
  readonly code: RequestFailure

  constructor(code: unknown) {
    super('Harness worker request failed.')
    this.code = requestFailure(code)
  }
}

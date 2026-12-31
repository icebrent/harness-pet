import { describe, expect, it } from 'vitest'
import { providerFailure, WorkerFailure } from '../src/main/request-error.js'
import { requestErrorText } from '../src/shared/request-error.js'

describe('private provider diagnostics', () => {
  const synthetic = 'private-example/fixture.json?token=synthetic prompt text'

  it.each([
    ['401 Unauthorized', 'auth'],
    ['ETIMEDOUT', 'timeout'],
    ['ECONNRESET', 'connection'],
    ['other', 'failed'],
  ])('sends only a fixed code for %s', (reason, expected) => {
    const code = providerFailure(new Error(reason + ' ' + synthetic))
    expect(code).toBe(expected)
    const failure = new WorkerFailure(code)
    expect(failure.code).toBe(expected)
    expect(requestErrorText(failure.code)).not.toContain(synthetic)
  })

  it('discards unexpected payloads at each boundary', () => {
    expect(providerFailure({ toString: () => { throw new Error(synthetic) } })).toBe('failed')
    expect(new WorkerFailure(synthetic).code).toBe('failed')
    expect(requestErrorText(synthetic)).toBe(requestErrorText('failed'))
    expect(requestErrorText('__proto__')).toBe(requestErrorText('failed'))
  })
})

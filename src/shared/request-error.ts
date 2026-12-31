export type RequestFailure = 'auth' | 'timeout' | 'connection' | 'failed'

// Only these codes may cross the worker and renderer boundaries.
export function requestFailure(value: unknown): RequestFailure {
  if (value === 'auth' || value === 'timeout' || value === 'connection') return value
  return 'failed'
}

export function requestErrorText(code: unknown): string {
  switch (requestFailure(code)) {
    case 'auth': return 'Check your Harness credentials and try again.'
    case 'timeout': return 'Harness timed out. Please try again.'
    case 'connection': return 'Unable to connect. Check your connection and try again.'
    default: return 'Harness could not complete the request. Please try again.'
  }
}

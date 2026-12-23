export function validParams(paramsMap: Record<string, any>) {
  for (const [key, value] of Object.entries(paramsMap)) {
    switch (key) {
      case 'id': {
        if (!value)
          throw new Error('"id" must be truthy')

        break
      }

      default: {
        if (!(typeof value === 'string' && value.length > 0))
          throw new Error(`Invalid param: "${key}"`)
      }
    }
  }
}

/**
 * Best-effort constant-time comparison: the time does not depend on where the strings differ.
 */
export function safeEqual(a: string, b: string) {
  if (typeof a !== 'string' || typeof b !== 'string')
    return a === b

  let diff = a.length ^ b.length
  for (let i = 0; i < a.length; i++)
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)

  return diff === 0
}

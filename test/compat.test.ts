import { createHash } from 'node:crypto'
import { SHash } from '#src/index.js'
import { describe, expect, it } from 'vitest'
// Written by the published versions named in each row. Never regenerate: users hold values like these.
import rows from './fixtures/published-hashes.json'

const sha256 = (input: string) => createHash('sha256').update(input).digest('hex')

describe('hashes from published versions', () => {
  it.each(rows)('shash $shash: $partition/$id', async ({ appSalt, partition, id, storedSalt, hash }) => {
    const { getHash, getExistHash, verifyHash, verifyExistHash } = new SHash<string | number>({
      getSalt: async (p, i) => p === partition && i === id ? storedSalt : undefined,
      setSalt: async () => { throw new Error('An existing salt must not be written') },
    }, sha256)

    // Some rows were written with a missing app salt; they must stay readable.
    const salt = appSalt as string
    await expect(getHash(salt, partition, id)).resolves.toBe(hash)
    await expect(getExistHash(salt, partition, id)).resolves.toBe(hash)
    await expect(verifyHash(salt, partition, id, hash)).resolves.toBeUndefined()
    await expect(verifyExistHash(salt, partition, id, hash)).resolves.toBeUndefined()
    await expect(verifyHash(`${salt}x`, partition, id, hash)).rejects.toThrowError('Hash mismatch')
  })
})

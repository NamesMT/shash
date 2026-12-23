import { SHash } from '#src/index.js'
import { describe, expect, it } from 'vitest'
import { MemoryStorage } from './utils/storage/memory'

const hasher = (input: string) => `hashed:${input}`

describe('reads', () => {
  it('verifyHash does not write a salt for an unknown id', async () => {
    const storage = new MemoryStorage()
    await expect(new SHash(storage, hasher).verifyHash('app', 'p', 'unknown', 'key')).rejects.toThrowError('Hash mismatch')
    expect(storage.store).toEqual({})
  })

  it('verifyHash keeps the stored salt when a read wrongly comes back empty', async () => {
    const storage = new MemoryStorage()
    const { getHash, verifyHash } = new SHash(storage, hasher)
    const key = await getHash('app', 'p', 'id')

    const { getSalt } = storage
    storage.getSalt = async () => {
      storage.getSalt = getSalt
      return undefined as any
    }
    await expect(verifyHash('app', 'p', 'id', key)).rejects.toThrowError('Hash mismatch')
    await expect(verifyHash('app', 'p', 'id', key)).resolves.toBeUndefined()
  })

  it('verifyHash still accepts an empty hash', async () => {
    const { getHash, verifyHash } = new SHash(new MemoryStorage(), () => '')
    await expect(verifyHash('app', 'p', 'id', await getHash('app', 'p', 'id'))).resolves.toBeUndefined()
  })
})

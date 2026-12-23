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

describe('salt creation', () => {
  it('throws instead of hashing "undefined" when the new salt cannot be read back', async () => {
    const inputs: string[] = []
    const { getHash } = new SHash({ getSalt: async () => undefined, setSalt: async () => {} }, (input) => {
      inputs.push(input)
      return input
    })
    await expect(getHash('app', 'p', 'id')).rejects.toThrowError('Salt could not be read back')
    expect(inputs).toEqual([])
  })
})

describe('storage that never returned its salts', () => {
  it.each([[undefined, 'undefined'], [null, 'null'], ['', '']])('getSalt returning %j: fails loudly, and the README recipe still reads old hashes', async (returned, text) => {
    // Published versions hashed whatever getSalt returned.
    const oldHash = hasher(`${returned}appp`)
    const { getHash } = new SHash({ getSalt: async () => returned as any, setSalt: async () => {} }, hasher)
    await expect(getHash('app', 'p', 'id')).rejects.toThrowError('github.com/NamesMT/shash#recover')

    const old = new SHash({ getSalt: async () => '-', setSalt: async () => {} }, input => hasher(text + input.slice(1)))
    await expect(old.verifyHash('app', 'p', 'id', oldHash)).resolves.toBeUndefined()
  })
})

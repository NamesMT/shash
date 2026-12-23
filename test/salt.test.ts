import type { SHashStorageInterface } from '#src/index.js'
import { AsyncLocalStorage } from 'node:async_hooks'
import { SHash } from '#src/index.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryStorage } from './utils/storage/memory'

const hasher = (input: string) => `hashed:${input}`
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** Several of these over one `rows` map act like separate servers sharing a database. */
class SlowStorage implements SHashStorageInterface {
  writes = 0
  constructor(public rows = new Map<string, string>(), private readMs = 1, private writeMs = 1) {}

  async getSalt(partition: string, id: string) {
    const value = this.rows.get(JSON.stringify([partition, id]))
    await sleep(this.readMs)
    return value
  }

  async setSalt(partition: string, id: string, value: string | undefined) {
    this.writes++
    await sleep(this.writeMs)
    if (value === undefined)
      this.rows.delete(JSON.stringify([partition, id]))
    else
      this.rows.set(JSON.stringify([partition, id]), value)
  }
}

class AtomicStorage extends SlowStorage {
  atomic = true

  async setSaltIfAbsent(partition: string, id: string, value: string) {
    await sleep(1)
    const key = JSON.stringify([partition, id])
    if (!this.rows.has(key))
      this.rows.set(key, value)
    return this.rows.get(key)!
  }
}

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

  it('compares the whole key', async () => {
    const { getHash, verifyHash, verifyExistHash } = new SHash(new MemoryStorage(), hasher)
    const key = await getHash('app', 'p', 'id')
    for (const wrong of ['', key.slice(0, -1), `${key}x`, `x${key.slice(1)}`, `${key.slice(0, -1)}x`, undefined as any]) {
      await expect(verifyHash('app', 'p', 'id', wrong)).rejects.toThrowError('Hash mismatch')
      await expect(verifyExistHash('app', 'p', 'id', wrong)).rejects.toThrowError('Hash mismatch')
    }
    await expect(verifyHash('app', 'p', 'id', key)).resolves.toBeUndefined()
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

  it('throws when setSaltIfAbsent does not return a salt', async () => {
    const { getHash } = new SHash({
      getSalt: async () => undefined,
      setSalt: async () => {},
      atomic: true,
      setSaltIfAbsent: async () => undefined as any,
    }, hasher)
    await expect(getHash('app', 'p', 'id')).rejects.toThrowError('setSaltIfAbsent')
  })

  it('creates one salt for concurrent first calls, across instances sharing a storage', async () => {
    const storage = new SlowStorage()
    const a = new SHash(storage, hasher)
    const b = new SHash(storage, hasher)
    const hashes = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? a : b).getHash('app', 'p', 'id')))
    expect(storage.writes).toBe(1)
    expect(new Set(hashes)).toEqual(new Set([await a.getExistHash('app', 'p', 'id')]))
  })

  it('does not replace a salt created while its first read was still pending', async () => {
    const storage = new SlowStorage()
    const { getHash } = new SHash(storage, hasher)
    const { getSalt } = storage
    let release!: () => void
    storage.getSalt = async () => {
      storage.getSalt = getSalt
      await new Promise<void>(resolve => release = resolve)
      return undefined
    }
    const late = getHash('app', 'p', 'id')
    const first = await getHash('app', 'p', 'id')
    release()
    await expect(late).resolves.toBe(first)
    expect(storage.writes).toBe(1)
  })

  it('keeps ids and partitions apart while creating', async () => {
    const storage = new SlowStorage()
    const { getHash } = new SHash(storage, hasher)
    await Promise.all([getHash('app', 'p', 'a'), getHash('app', 'p', 'b'), getHash('app', 'q', 'a')])
    expect(new Set(storage.rows.values()).size).toBe(3)
  })

  it('can retry after a failed creation', async () => {
    const storage = new SlowStorage()
    const { getHash, getExistHash } = new SHash(storage, hasher)
    const { setSalt } = storage
    storage.setSalt = async () => {
      storage.setSalt = setSalt
      throw new Error('database down')
    }
    await expect(getHash('app', 'p', 'id')).rejects.toThrowError('database down')
    const hash = await getHash('app', 'p', 'id')
    await expect(getExistHash('app', 'p', 'id')).resolves.toBe(hash)
  })

  it('ignores setSaltIfAbsent unless the storage declares it atomic', async () => {
    // RPC proxies answer to every property name.
    const rows = new SlowStorage()
    const proxy = new Proxy(rows, {
      get: (target, name) => name in target
        ? (target as any)[name].bind?.(target) ?? (target as any)[name]
        : async () => { throw new Error(`no such method ${String(name)}`) },
    })
    const { getHash, verifyHash } = new SHash(proxy, hasher)
    await verifyHash('app', 'p', 'id', await getHash('app', 'p', 'id'))
  })

  it('uses setSaltIfAbsent so separate servers agree on one salt', async () => {
    const rows = new Map<string, string>()
    // Without the atomic method, these latencies make the first server return a hash of a replaced salt.
    const fast = new AtomicStorage(rows, 1, 1)
    const slow = new AtomicStorage(rows, 1, 20)
    const hashes = await Promise.all([fast, slow].map(storage => new SHash(storage, hasher).getHash('app', 'p', 'id')))
    expect(hashes[0]).toBe(hashes[1])
    expect(fast.writes + slow.writes).toBe(0)
  })
})

describe('waiting for another creation', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  /** Resolves to the hash made by the call and what a later read in the same context gives. */
  async function getThenRead({ getHash, getExistHash }: SHash) {
    return [await getHash('app', 'p', 'id'), await getExistHash('app', 'p', 'id')]
  }

  it('uses the salt of its own tenant when one storage object serves several', async () => {
    const tenant = new AsyncLocalStorage<string>()
    const databases: Record<string, SlowStorage> = { a: new SlowStorage(), b: new SlowStorage() }
    const shash = new SHash({
      getSalt: (partition, id) => databases[tenant.getStore()!].getSalt(partition, id),
      setSalt: (partition, id, value) => databases[tenant.getStore()!].setSalt(partition, id, value),
    }, hasher)

    for (const [hash, later] of await Promise.all(['a', 'b'].map(name => tenant.run(name, () => getThenRead(shash)))))
      expect(later).toBe(hash)
    expect([databases.a.rows.size, databases.b.rows.size]).toEqual([1, 1])
  })

  it('does not use a salt from a transaction that rolled back', async () => {
    const committed = new Map<string, string>()
    const transaction = new AsyncLocalStorage<Map<string, string>>()
    const shash = new SHash({
      getSalt: async (_, id) => {
        await sleep(1)
        return transaction.getStore()!.get(id) ?? committed.get(id)
      },
      setSalt: async (_, id, value) => {
        await sleep(1)
        transaction.getStore()!.set(id, value!)
      },
    }, hasher)

    const rolledBack = transaction.run(new Map(), () => getThenRead(shash))
    const rows = new Map<string, string>()
    const [hash] = await transaction.run(rows, () => getThenRead(shash))
    await rolledBack
    rows.forEach((value, id) => committed.set(id, value))

    await expect(transaction.run(new Map(), () => shash.getExistHash('app', 'p', 'id'))).resolves.toBe(hash)
  })

  it('does not use a salt that cleanSalt removed during creation', async () => {
    const storage = new SlowStorage()
    const { getSalt } = storage
    let slow = true
    storage.getSalt = async (partition, id) => {
      const value = await getSalt.call(storage, partition, id)
      if (value && slow) {
        slow = false
        await sleep(40)
      }
      return value
    }
    const shash = new SHash(storage, hasher)
    const first = shash.getHash('app', 'p', 'id')
    await sleep(20)
    await shash.cleanSalt('p', 'id')
    const [hash, later] = await getThenRead(shash)
    await first
    expect(later).toBe(hash)
  })

  it('does not fail because another caller failed', async () => {
    const storage = new SlowStorage()
    const { setSalt } = storage
    storage.setSalt = async () => {
      storage.setSalt = setSalt
      await sleep(5)
      throw new Error('database down')
    }
    const { getHash } = new SHash(storage, hasher)
    const results = await Promise.allSettled([1, 2, 3].map(() => getHash('app', 'p', 'id')))
    expect(results.map(result => result.status)).toEqual(['rejected', 'fulfilled', 'fulfilled'])
    expect(storage.writes).toBe(1)
  })

  it('takes over from a creation that never finishes, still creating one salt', async () => {
    vi.useFakeTimers()
    void vi.advanceTimersByTimeAsync(60_000)
    const storage = new SlowStorage()
    const { setSalt } = storage
    storage.setSalt = () => {
      storage.setSalt = setSalt
      return new Promise(() => {})
    }
    const { getHash } = new SHash(storage, hasher)
    getHash('app', 'p', 'id')
    await sleep(5)
    const hashes = await Promise.all(Array.from({ length: 5 }, () => getHash('app', 'p', 'id')))
    expect(new Set(hashes).size).toBe(1)
    expect(storage.writes).toBe(1)
  })

  it('does not deadlock when the other creation waits for a lock this caller holds', async () => {
    vi.useFakeTimers()
    void vi.advanceTimersByTimeAsync(60_000)
    let commit!: () => void
    const lock = new Promise<void>(resolve => commit = resolve)
    const storage = new SlowStorage()
    const { setSalt } = storage
    storage.setSalt = async () => {
      storage.setSalt = setSalt
      await lock
    }
    const { getHash, getExistHash } = new SHash(storage, hasher)
    const blocked = getHash('app', 'p', 'id')
    await sleep(5)
    const hash = await getHash('app', 'p', 'id')
    commit()
    await blocked
    await expect(getExistHash('app', 'p', 'id')).resolves.toBe(hash)
  })

  it.each([600, 5000])('does not replace a salt whose write takes %i ms', async (writeMs) => {
    vi.useFakeTimers()
    const { getHash, getExistHash } = new SHash(new SlowStorage(new Map(), 5, writeMs), hasher)
    void vi.advanceTimersByTimeAsync(60_000)
    const hashes = await Promise.all(Array.from({ length: 10 }, () => getHash('app', 'p', 'id')))
    expect(new Set(hashes)).toEqual(new Set([await getExistHash('app', 'p', 'id')]))
  })

  it('creates a salt when `atomic` is set but the method is missing', async () => {
    const storage = Object.assign(new SlowStorage(), { atomic: true })
    const [hash, later] = await getThenRead(new SHash(storage, hasher))
    expect(later).toBe(hash)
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

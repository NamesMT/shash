/**
 * @module SHash
 */

import { safeEqual, validParams } from './utils'

export interface SHashStorageInterface<I = string> {
  /**
   * Get the salt of the given partition and id.
   */
  getSalt: (partition: string, id: I) => Promise<string | undefined>

  /**
   * Set the salt for the given partition and id.
   */
  setSalt: (partition: string, id: I, value: string | undefined) => Promise<void>

  /**
   * Set to `true` if `setSaltIfAbsent` is implemented, otherwise it is never called.  
   * Needed for safe first use when several processes share the storage.
   */
  atomic?: boolean

  /**
   * Atomically store `value` only if there is no salt yet (a cleared salt counts as none),
   * then return the salt that is now stored, whoever wrote it.
   */
  setSaltIfAbsent?: (partition: string, id: I, value: string) => Promise<string>
}

interface Creation {
  settled: Promise<unknown>
  /** When other callers stop waiting for it. */
  expires: number
}

/**
 * Longest wait for one creation: it may hang, or be blocked by a lock that the waiting caller holds.
 * Kept long, because taking over from a write that is only slow replaces a salt already in use.
 */
const MAX_WAIT = 10_000
/** Longest total wait per caller, when several creations for the id follow each other. */
const MAX_TOTAL_WAIT = 30_000

/** Salt creations in progress, shared by every SHash that uses the same storage object. */
const creations = new WeakMap<object, Map<string, Map<unknown, Creation>>>()

/**
 * Main entry of the module, create your SHash helpers with this class.
 * 
 * @param storage - The storage interface, implementing SHashStorageInterface.
 * @param hasher - The hashing algorithm, which should return a string.
 */
export class SHash<I = string> {
  constructor(private storage: SHashStorageInterface<I>, private hasher: (input: string) => string | Promise<string>) { }

  /**
   * Get a hash for a given partition and id.  
   * Will create the hash if it does not exist.
   */
  getHash = async (salt: string, partition: string, id: I): Promise<string> => {
    return this._getHash(salt, partition, id, true) as Promise<string>
  }

  /**
   * Get the existing hash of a given partition and id.
   */
  getExistHash = async (salt: string, partition: string, id: I) => {
    return this._getHash(salt, partition, id, false)
  }

  /**
   * Get existing hash of the given partition and id, then verify it with the given key.  
   * Never creates a salt.
   * 
   * Throws when the hash does not exist or does not match the given key.
   */
  verifyHash = async (salt: string, partition: string, id: I, key: string) => {
    const hash = await this.getExistHash(salt, partition, id)
    if (hash === undefined || !safeEqual(hash, key))
      throw new Error('Hash mismatch')
  }

  /**
   * Get existing hash of the given partition and id, then verify it with the given key.
   * 
   * Throws when the hash does not exist or does not match the given key.
   */
  verifyExistHash = async (salt: string, partition: string, id: I, key: string) => {
    const hash = await this.getExistHash(salt, partition, id)
    if (!hash || !safeEqual(hash, key))
      throw new Error('Hash mismatch')
  }

  cleanSalt = async (partition: string, id: I) => {
    validParams({ partition, id })

    await this.storage.setSalt(partition, id, undefined)
  }

  private _getHash = async (salt: string, partition: string, id: I, create = true): Promise<string | undefined> => {
    validParams({ partition, id })

    const statefulSalt = await this.storage.getSalt(partition, id)
      || (create ? await this.createSalt(partition, id) : undefined)

    if (!statefulSalt)
      return

    return await this.hasher(`${statefulSalt}${salt}${partition}`)
  }

  /**
   * Only returns a salt that this call got from the storage itself. Another caller's salt may belong to
   * another tenant or to a transaction that rolls back, so concurrent calls wait for it but never use it.
   * 
   * Object ids are matched by reference.
   */
  private createSalt = async (partition: string, id: I): Promise<string> => {
    if (this.storage.atomic === true && typeof this.storage.setSaltIfAbsent === 'function') {
      const stored = await this.storage.setSaltIfAbsent(partition, id, crypto.randomUUID())
      if (typeof stored !== 'string' || !stored)
        throw new Error('setSaltIfAbsent must return the stored salt')

      return stored
    }

    const giveUp = Date.now() + MAX_TOTAL_WAIT
    let other = creations.get(this.storage)?.get(partition)?.get(id)
    while (other && Date.now() < giveUp) {
      await waitFor(other.settled, Math.min(other.expires, giveUp) - Date.now())

      const stored = await this.storage.getSalt(partition, id)
      if (stored)
        return stored

      const latest = creations.get(this.storage)?.get(partition)?.get(id)
      // Still the same one: it did not finish in time, so take over.
      other = latest === other ? undefined : latest
    }

    return await this.trackCreation(partition, id, this._createSalt(partition, id))
  }

  private trackCreation = (partition: string, id: I, creation: Promise<string>): Promise<string> => {
    let partitions = creations.get(this.storage)
    if (!partitions)
      creations.set(this.storage, partitions = new Map())

    let ids = partitions.get(partition)
    if (!ids)
      partitions.set(partition, ids = new Map())

    const entry: Creation = { settled: creation, expires: Date.now() + MAX_WAIT }
    ids.set(id, entry)

    return creation.finally(() => {
      if (ids.get(id) !== entry)
        return
      ids.delete(id)
      if (ids.size === 0)
        partitions.delete(partition)
    })
  }

  private _createSalt = async (partition: string, id: I): Promise<string> => {
    // Another call may have created the salt since the caller looked.
    const existing = await this.storage.getSalt(partition, id)
    if (existing)
      return existing

    await this.storage.setSalt(partition, id, crypto.randomUUID())

    // Another process may have replaced it, so use what is stored, not what was written.
    const stored = await this.storage.getSalt(partition, id)
    if (!stored) {
      throw new Error('Salt could not be read back after creating it, the storage must return its own writes. '
        + 'If it never returned salts, existing data can still be read: https://github.com/NamesMT/shash#recover-data-made-without-a-stored-salt')
    }

    return stored
  }
}

/** Resolves when `promise` settles or after `ms`, whichever is first. */
function waitFor(promise: Promise<unknown>, ms: number) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, Math.max(ms, 0))
    const done = () => {
      clearTimeout(timer)
      resolve()
    }
    promise.then(done, done)
  })
}

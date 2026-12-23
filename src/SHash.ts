/**
 * @module SHash
 */

import { validParams } from './utils'

export interface SHashStorageInterface<I = string> {
  /**
   * Get the salt of the given partition and id.
   */
  getSalt: (partition: string, id: I) => Promise<string | undefined>

  /**
   * Set the salt for the given partition and id.
   */
  setSalt: (partition: string, id: I, value: string | undefined) => Promise<void>
}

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
    if (hash === undefined || hash !== key)
      throw new Error('Hash mismatch')
  }

  /**
   * Get existing hash of the given partition and id, then verify it with the given key.
   * 
   * Throws when the hash does not exist or does not match the given key.
   */
  verifyExistHash = async (salt: string, partition: string, id: I, key: string) => {
    const hash = await this.getExistHash(salt, partition, id)
    if (!hash || hash !== key)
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

  private createSalt = async (partition: string, id: I): Promise<string> => {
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

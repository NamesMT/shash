# shash ![TypeScript heart icon](https://img.shields.io/badge/♡-%23007ACC.svg?logo=typescript&logoColor=white)

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![Codecov][codecov-src]][codecov-href]
[![Bundlejs][bundlejs-src]][bundlejs-href]
[![jsDocs.io][jsDocs-src]][jsDocs-href]

**shash** (SHash - Stateful-salt Hash)

SHash is not a cryptographic hashing algorithm, it is a collection of helpers to implement a hash secret system with multiple layers of security.

SHash requires a storage interface to be passed in, which is used to store the stateful salt.

SHash aims to be simple and easy to use, to help you implement a hash secret with multiple layers of security:  
SHash stores a stateful salt, which means that there is a layer of database/storage.  
SHash allows you to specify your additional salt, which could add two layers: hard-coded salt and environment salt.  
The hashed value is calculated as needed with all the salts and is not stored.  

**Not for passwords.** Do not use SHash for passwords or anything else a person chooses, whichever hasher you pass. Use Argon2id from a password library and store its full output. SHash is for server-generated tokens and keys.

The hashing algorithm is not included. Pass a deterministic cryptographic hash such as SHA-256: a hasher that adds its own random salt cannot work here.

## Features
- [x] TypeScript ready!

## Usage
### Install package:
```sh
# npm
npm install @namesmt/shash

# yarn
yarn add @namesmt/shash

# pnpm (recommended)
pnpm install @namesmt/shash
```

### Import and use:
```ts
import type { SHashStorageInterface } from '@namesmt/shash'
import { SHash } from '@namesmt/shash'

/**
 * This is a simple in-memory storage implementation.
 * 
 * This is not recommended for production use, but it is useful for testing.
 */
class MemoryStorage implements SHashStorageInterface {
  store: Record<string, string> = {}

  // Unlike `${partition}#${id}`, this keeps ('a#b', 'c') and ('a', 'b#c') apart.
  // If you already have stored salts, keep your current key format.
  key(partition: string, id: string) { return JSON.stringify([partition, id]) }

  async getSalt(partition: string, id: string) { return this.store[this.key(partition, id)] }
  async setSalt(partition: string, id: string, value: string | undefined) {
    if (value === undefined)
      delete this.store[this.key(partition, id)]
    else
      this.store[this.key(partition, id)] = value
  }

  // Optional, see "Storage" below.
  atomic = true
  async setSaltIfAbsent(partition: string, id: string, value: string) {
    return this.store[this.key(partition, id)] ||= value
  }
}

async function sha256(input: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

// Use at least 32 random bytes, and check it before use (see "App salt" below).
const appSalt = process.env.SECRET_SAUCE
if (!appSalt)
  throw new Error('SECRET_SAUCE is not set')

const {
  getHash, // Returns the hash, creating the stateful salt for the partition and id if it does not exist.
  getExistHash, // Returns the hash only if the stateful salt exists.
  verifyHash, // Throws if the key does not match or the stateful salt does not exist. Never creates a salt.
  verifyExistHash, // Same as verifyHash.
  cleanSalt, // Removes the stateful salt for the partition and id.
} = new SHash(new MemoryStorage(), sha256)

const hash = await getHash(appSalt, 'partition', 'id')
await verifyHash(appSalt, 'partition', 'id', hash)
```

### App salt

The first argument is your app secret. SHash does **not** check it: `undefined` and `''` are accepted and leave only the stored salt protecting the hash.

Do not build it straight from an environment variable. `` `salted${env.SECRET_SAUCE}` `` becomes `saltedundefined` when the variable is missing, and SHash cannot detect that. Check the variable first, as above.

Changing the app salt changes every hash. If you already use a prefix like `salted`, keep it and only add the check. If hashes were made while the variable was missing, they still verify with the exact value used then, such as `'saltedundefined'`.

### Storage

- Reads must see earlier writes. If a new salt cannot be read back, `getHash` throws.
- First use of an id is safe within one process, as long as callers share the storage object (and the id object, if ids are objects). Concurrent calls wait for each other, at most 30 seconds in total. If a write takes longer than 10 seconds, others stop waiting for it and the race below is possible.
- **Several processes or servers:** implement `setSaltIfAbsent` and set `atomic = true` on the storage. Without `atomic`, the method is never called: two processes can create a salt for the same id at the same time, or a stale read can replace a good salt. Hashes made with the lost salt never verify again.

`setSaltIfAbsent(partition, id, value)` must atomically store `value` only if there is no salt, then return the salt that is now stored. A salt cleared by `cleanSalt` counts as no salt.

| storage | how |
| --- | --- |
| SQL | `INSERT … ON CONFLICT (partition, id) DO UPDATE SET salt = excluded.salt WHERE salts.salt IS NULL`, then `SELECT` from the primary |
| Redis | `SET key value NX`, then `GET` |
| DynamoDB | `PutItem` with `attribute_not_exists`, then a strongly consistent `GetItem` |

### Recover data made without a stored salt

If `getSalt` never returned a salt, versions up to 0.3.9 silently hashed `undefined`, `null` or an empty string in its place, so the stored layer gave no protection. Newer versions throw instead. The old values can still be reproduced:

```ts
const returned = 'undefined' // what getSalt gave back, as text: 'undefined', 'null' or ''

const old = new SHash(
  { getSalt: async () => '-', setSalt: async () => {} },
  input => sha256(returned + input.slice(1)), // replaces the '-'
)
await old.verifyHash(appSalt, 'partition', 'id', hash)
```

For SEncrypt, use the same `getSalt` and hasher to decrypt, then encrypt again with a storage that keeps its salts.

## Releasing

Run `pnpm install` before checking a version locally. Use a higher SemVer without a leading `v` or build metadata. For example, `1.0.0-rc.10` follows `1.0.0-rc.2`.

Prereleases are marked on GitHub and published to npm under `next`, leaving `latest` unchanged.

If npm publication fails after the GitHub release, check npm for the exact version and any pending approvals. Once you confirm the upload failed, dispatch **Release** on `main` with the same version and **publish-only**. Select **dry-run** as well to check the retry without uploading. Only the release workflow and repository URL may differ from the tag.

Releases are version-first and dispatched by hand: one workflow run does the whole release,
so a `git push` on its own never publishes anything.

1. Go to **Actions → Release → Run workflow** and give it the version to ship, e.g. `0.4.0`.
2. [`.github/workflows/release.yml`](.github/workflows/release.yml) verifies the version,
   lints/type-checks/tests, then lets [changelogen](https://github.com/unjs/changelogen) write
   the changelog, bump `package.json`, commit and tag `v<version>`. It pushes that commit and
   tag, creates the GitHub release, and publishes to npm with a short-lived
   [OIDC](https://docs.npmjs.com/generating-provenance-statements) token and `--provenance`.

Tick **dry-run** to do everything up to the commit and stop there — nothing is written back.

Locally, `pnpm run release:check <version>` validates a version against `package.json`, and
`pnpm run release:preview` prints the changelog the next release would get.

## Roadmap
- [ ] Become the legendary 10000x developer

## License [![License][license-src]][license-href]
[MIT](./LICENSE) License © 2024 [NamesMT](https://github.com/NamesMT)

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/@namesmt/shash?labelColor=18181B&color=F0DB4F
[npm-version-href]: https://npmjs.com/package/@namesmt/shash
[npm-downloads-src]: https://img.shields.io/npm/dm/@namesmt/shash?labelColor=18181B&color=F0DB4F
[npm-downloads-href]: https://npmjs.com/package/@namesmt/shash
[codecov-src]: https://img.shields.io/codecov/c/gh/namesmt/shash/main?labelColor=18181B&color=F0DB4F
[codecov-href]: https://codecov.io/gh/namesmt/shash
[license-src]: https://img.shields.io/github/license/namesmt/shash.svg?labelColor=18181B&color=F0DB4F
[license-href]: https://github.com/namesmt/shash/blob/main/LICENSE
[bundlejs-src]: https://img.shields.io/bundlejs/size/@namesmt/shash?labelColor=18181B&color=F0DB4F
[bundlejs-href]: https://bundlejs.com/?q=@namesmt/shash
[jsDocs-src]: https://img.shields.io/badge/Check_out-jsDocs.io---?labelColor=18181B&color=F0DB4F
[jsDocs-href]: https://www.jsdocs.io/package/@namesmt/shash

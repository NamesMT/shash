# Changelog


## v0.3.10

[compare changes](https://github.com/NamesMT/shash/compare/v0.3.9...v0.3.10)

### 🩹 Fixes

- Stop verifyHash from creating or replacing salts ([485c760](https://github.com/NamesMT/shash/commit/485c760))
- Throw when a new salt cannot be read back instead of hashing "undefined" ([e94283e](https://github.com/NamesMT/shash/commit/e94283e))
- Create one salt for concurrent first calls and support atomic storage ([3490751](https://github.com/NamesMT/shash/commit/3490751))
- Compare hashes without revealing where they differ ([578e7be](https://github.com/NamesMT/shash/commit/578e7be))

### 📖 Documentation

- Require a checked app salt and rule out passwords ([756eb4d](https://github.com/NamesMT/shash/commit/756eb4d))

### ✅ Tests

- Pin hashes made by published versions ([64488c9](https://github.com/NamesMT/shash/commit/64488c9))

### 🤖 CI

- Check npm provenance metadata and support guarded publish-only retries ([189adce](https://github.com/NamesMT/shash/commit/189adce))
- Update Node actions and limit checkout credentials to read-only fetches ([0a2b209](https://github.com/NamesMT/shash/commit/0a2b209))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))
- Trung Dang ([@NamesMT](https://github.com/NamesMT))

## v0.3.9

[compare changes](https://github.com/NamesMT/shash/compare/v0.3.8...v0.3.9)

### 🩹 Fixes

- **release:** Validate canonical versions and order prereleases with semver ([f257ee6](https://github.com/NamesMT/shash/commit/f257ee6))
- **release:** Validate notes before pushing the commit and tag atomically ([5c544ab](https://github.com/NamesMT/shash/commit/5c544ab))
- Build distribution files for clean npm and pnpm packs ([56ee8eb](https://github.com/NamesMT/shash/commit/56ee8eb))
- Mark GitHub prereleases and publish them to npm next ([477aa2c](https://github.com/NamesMT/shash/commit/477aa2c))

### 📖 Documentation

- Add the working-method, conciseness and user-docs rules ([ba9b847](https://github.com/NamesMT/shash/commit/ba9b847))
- Fix an invented command in AGENTS.md ([4d8051e](https://github.com/NamesMT/shash/commit/4d8051e))
- Make the README rule a preference, not a false description ([2517010](https://github.com/NamesMT/shash/commit/2517010))
- Add the three-tier docs convention ([125ab30](https://github.com/NamesMT/shash/commit/125ab30))
- **agent:** Canonical section names and order, and the method inline ([cb2b1f0](https://github.com/NamesMT/shash/commit/cb2b1f0))
- **agents:** Bound code-comment length, not just its topic ([a015fa0](https://github.com/NamesMT/shash/commit/a015fa0))
- Re-baseline agent docs onto canonical blocks ([4706432](https://github.com/NamesMT/shash/commit/4706432))

### 🏡 Chore

- **devcontainer:** Migrate pnpm store mount to XDG ~/.local/share/pnpm ([cac5e0b](https://github.com/NamesMT/shash/commit/cac5e0b))
- Upgrade TypeScript, Vitest and Vite and load source exports in the playground ([666e69d](https://github.com/NamesMT/shash/commit/666e69d))

### ✅ Tests

- **release:** Distinguish invalid versions from non-increasing updates ([6398d2d](https://github.com/NamesMT/shash/commit/6398d2d))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))
- Codex
- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.3.8

[compare changes](https://github.com/NamesMT/shash/compare/v0.3.7...v0.3.8)

### 📖 Documentation

- Add npm metadata and correct repository URL casing ([24ac22d](https://github.com/NamesMT/shash/commit/24ac22d))

### 🏡 Chore

- **devcontainer:** Migrate from Alpine (musl) to Arch (glibc) image ([5d6a9c8](https://github.com/NamesMT/shash/commit/5d6a9c8))
- **devcontainer:** Bootstrap pnpm via corepack when missing ([b874a8b](https://github.com/NamesMT/shash/commit/b874a8b))

### 🤖 CI

- **release:** Dispatch releases by hand and add an AGENTS.md ([fe85892](https://github.com/NamesMT/shash/commit/fe85892))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.3.7

[compare changes](https://github.com/namesmt/shash/compare/v0.3.6...v0.3.7)

### 💅 Refactors

- Use crypto.randomUUID for stateful salt ([ec08447](https://github.com/namesmt/shash/commit/ec08447))

### 📦 Build

- ⚠️  Migrate to tsdown with native import maps ([7148e9d](https://github.com/namesmt/shash/commit/7148e9d))

### 🤖 CI

- Bump node to 22 and codecov-action to v5 ([e848e18](https://github.com/namesmt/shash/commit/e848e18))

#### ⚠️ Breaking Changes

- ⚠️  Migrate to tsdown with native import maps ([7148e9d](https://github.com/namesmt/shash/commit/7148e9d))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.3.6

[compare changes](https://github.com/namesmt/shash/compare/v0.3.5...v0.3.6)

### 🩹 Fixes

- **types:** Exclude playground from root typecheck ([d3551da](https://github.com/namesmt/shash/commit/d3551da))
- Use relative paths (drop deprecated `baseUrl`) ([dab288d](https://github.com/namesmt/shash/commit/dab288d))

### 📖 Documentation

- Fix SHash JSDoc grammar ([45db6d7](https://github.com/namesmt/shash/commit/45db6d7))

### 🏡 Chore

- Migrate to pnpm 12 ([2fb25f9](https://github.com/namesmt/shash/commit/2fb25f9))

### 🤖 CI

- Use pnpm/action-setup for pnpm 12 ([4cceb32](https://github.com/namesmt/shash/commit/4cceb32))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.3.5

[compare changes](https://github.com/namesmt/shash/compare/v0.3.4...v0.3.5)

### 🚀 Enhancements

- Accept more flexible `id` ([930d55f](https://github.com/namesmt/shash/commit/930d55f))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.3.4

[compare changes](https://github.com/namesmt/shash/compare/v0.3.3...v0.3.4)

### 🚀 Enhancements

- Add `cleanSalt`, tests, and update MemoryStorage implement ([7510496](https://github.com/namesmt/shash/commit/7510496))

### 🏡 Chore

- Retro-update CHANGELOG ([8759994](https://github.com/namesmt/shash/commit/8759994))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.3.3

[compare changes](https://github.com/namesmt/shash/compare/v0.3.2...v0.3.3)

### 🌊 Types

- **setSalt:** Should allow undefined value for cleaning the salt ([37dd58c](https://github.com/namesmt/shash/commit/37dd58c)) (minor types breaking)

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.3.2

[compare changes](https://github.com/namesmt/shash/compare/v0.3.1...v0.3.2)

### 🩹 Fixes

- `validParams` error message ([211e782](https://github.com/namesmt/shash/commit/211e782))

### 🏡 Chore

- Housekeeping ([5361677](https://github.com/namesmt/shash/commit/5361677))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.3.1

[compare changes](https://github.com/namesmt/shash/compare/v0.3.0...v0.3.1)

### 🏡 Chore

- Remove old `SHash.md` in source ([93e806e](https://github.com/namesmt/shash/commit/93e806e))
- Remove old comment ([b96182b](https://github.com/namesmt/shash/commit/b96182b))
- JSDoc and move valid function out of class ([c642a2e](https://github.com/namesmt/shash/commit/c642a2e))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.3.0

[compare changes](https://github.com/namesmt/shash/compare/v0.2.1...v0.3.0)

### 💅 Refactors

- ⚠️  Remove sample `MemoryStorage` export ([e11a635](https://github.com/namesmt/shash/commit/e11a635))

### 📖 Documentation

- **README:** Update ([82eb0d4](https://github.com/namesmt/shash/commit/82eb0d4))
- **README:** Update ([7e22471](https://github.com/namesmt/shash/commit/7e22471))

### 🏡 Chore

- Update recommended extensions list ([dda3622](https://github.com/namesmt/shash/commit/dda3622))

#### ⚠️ Breaking Changes

- ⚠️  Remove sample `MemoryStorage` export ([e11a635](https://github.com/namesmt/shash/commit/e11a635))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))
- Trung Dang ([@NamesMT](http://github.com/NamesMT))

## v0.2.1

[compare changes](https://github.com/namesmt/shash/compare/v0.2.0...v0.2.1)

### 🩹 Fixes

- Should support destructured usage ([106f500](https://github.com/namesmt/shash/commit/106f500))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.2.0

[compare changes](https://github.com/namesmt/shash/compare/v0.1.1...v0.2.0)

### 💅 Refactors

- ⚠️  Refactored to `SHash` class ([975f430](https://github.com/namesmt/shash/commit/975f430))

### 📖 Documentation

- **storage/memory:** Add JSDoc ([9d6f0e5](https://github.com/namesmt/shash/commit/9d6f0e5))
- **README:** Populate usage docs ([b1091a3](https://github.com/namesmt/shash/commit/b1091a3))

#### ⚠️ Breaking Changes

- ⚠️  Refactored to `SHash` class ([975f430](https://github.com/namesmt/shash/commit/975f430))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.1.1

[compare changes](https://github.com/namesmt/shash/compare/v0.1.0...v0.1.1)

### 🩹 Fixes

- Build error due to `unbuild` alias bug ([311d76c](https://github.com/namesmt/shash/commit/311d76c))

### 🏡 Chore

- Rename to namespace ([d247098](https://github.com/namesmt/shash/commit/d247098))
- Exports `MemoryStorage` ([1cc374c](https://github.com/namesmt/shash/commit/1cc374c))
- Remove unused deps ([b01dc5f](https://github.com/namesmt/shash/commit/b01dc5f))

### ✅ Tests

- Exclude `shared.config.ts` from coverage check ([0e12a84](https://github.com/namesmt/shash/commit/0e12a84))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.1.0


### 🏡 Chore

- Init ([e2e8fab](https://github.com/namesmt/shash/commit/e2e8fab))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

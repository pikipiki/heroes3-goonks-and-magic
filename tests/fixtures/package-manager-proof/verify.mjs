import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const historical = Object.freeze({
  'package.json': [
    'legacy-manifest.json',
    '2fb83832a1ab1e038fec42e6997f2521a1fe832103fa58c639e903cf713593bb',
  ],
  'package-lock.json': [
    'legacy-lock.json',
    '6d765b0bba6944ee8d6db419146b527cebb8bac8ef3dee688527ac137c223290',
  ],
})
const qualified = Object.freeze({
  'package.json':
    '70a260847a8342024d15ffaf2e9ef6b3fc2215dc39aad7f2deab38ff600084ea',
  'pnpm-lock.yaml':
    '8a9a8cc79145d368ea16728eb058c5ae5188d27c6648e294339f54e9221366d8',
  'pnpm-workspace.yaml':
    '838ea60f85998ef6c60cd7e6d4b5c2595f85ac7c4a431fa270607f2642d0a237',
})
const qualifiedTest = Buffer.from(
  '"test": "pnpm run build:ui && node --test tests/*.test.mjs"',
)
const preloadedTest = Buffer.from(
  '"test": "pnpm run build:ui && node --import ./scripts/register-browser-modules.mts --test tests/*.test.mjs"',
)
const upgradedTestTools = Object.freeze({
  'playwright-core': ['1.56.1', '1.65.2'],
})
const addedDependencies = Object.freeze({ zod: '4.6.7' })
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

function checkedLegacy(file) {
  const [snapshot, expected] = historical[file]
  const bytes = readFileSync(new URL(snapshot, import.meta.url))
  assert.equal(sha256(bytes), expected, snapshot)
  return bytes
}

function qualifiedManifest(root) {
  const bytes = readFileSync(join(root, 'package.json'))
  const offset = bytes.indexOf(preloadedTest)

  if (offset < 0) return bytes

  return Buffer.concat([
    bytes.subarray(0, offset),
    qualifiedTest,
    bytes.subarray(offset + preloadedTest.length),
  ])
}

function assertQualifiedRoot(root) {
  assert(
    !existsSync(join(root, 'package-lock.json')),
    'mixed active package managers',
  )
  const manifest = qualifiedManifest(root)

  for (const [file, hash] of Object.entries(qualified)) {
    const bytes =
      file === 'package.json' ? manifest : readFileSync(join(root, file))

    assert.equal(sha256(bytes), hash, file)
  }

  const current = JSON.parse(manifest.toString('utf8'))
  assert.equal(current.packageManager, 'pnpm@12.3.4')
  delete current.packageManager
  const legacy = JSON.parse(checkedLegacy('package.json'))
  for (const [name, [original, upgraded]] of Object.entries(
    upgradedTestTools,
  )) {
    assert.equal(legacy.devDependencies[name], original, name)
    assert.equal(current.devDependencies[name], upgraded, name)
    current.devDependencies[name] = original
  }
  for (const [name, version] of Object.entries(addedDependencies)) {
    assert(!Object.hasOwn(legacy.dependencies, name), name)
    assert.equal(current.dependencies[name], version, name)
    delete current.dependencies[name]
  }
  for (const [script, command] of Object.entries(current.scripts)) {
    current.scripts[script] = command.replaceAll('pnpm run', 'npm run')
  }
  assert.deepEqual(current, legacy)
  checkedLegacy('package-lock.json')
}

export function assertHistoricalPackageBinding(
  file,
  expected,
  root = process.cwd(),
) {
  if (
    !Object.hasOwn(historical, file) ||
    !existsSync(join(root, 'pnpm-lock.yaml'))
  )
    return false
  assert.equal(expected, historical[file][1], file)
  checkedLegacy(file)
  assertQualifiedRoot(root)
  return true
}

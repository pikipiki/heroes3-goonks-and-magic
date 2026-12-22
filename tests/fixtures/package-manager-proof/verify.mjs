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
    'bda2559ea579629d3c038e9f79231ba1b6097218e59c0f733dc2d3f471dbcf9a',
  'pnpm-lock.yaml':
    'c65e7102a3e8cea74ac6b11c1801e0ad1861d2fdeee51a2d07543d2a369b7afd',
  'pnpm-workspace.yaml':
    '838ea60f85998ef6c60cd7e6d4b5c2595f85ac7c4a431fa270607f2642d0a237',
})
const upgradedTestTools = Object.freeze({
  'playwright-core': ['1.56.1', '1.65.2'],
})
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

function checkedLegacy(file) {
  const [snapshot, expected] = historical[file]
  const bytes = readFileSync(new URL(snapshot, import.meta.url))
  assert.equal(sha256(bytes), expected, snapshot)
  return bytes
}

function assertQualifiedRoot(root) {
  assert(
    !existsSync(join(root, 'package-lock.json')),
    'mixed active package managers',
  )
  for (const [file, hash] of Object.entries(qualified)) {
    assert.equal(sha256(readFileSync(join(root, file))), hash, file)
  }
  const current = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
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

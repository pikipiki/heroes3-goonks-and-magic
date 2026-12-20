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
    'ba8466f78151958aaed8c6cdd3297fadb499144ff3c749120b289f58677c7b10',
  'pnpm-lock.yaml':
    '09025f9ee522b430a16a1bb428f7b0c209217087502a24987f661cb8b10ca12f',
  'pnpm-workspace.yaml':
    '838ea60f85998ef6c60cd7e6d4b5c2595f85ac7c4a431fa270607f2642d0a237',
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
  for (const [script, command] of Object.entries(current.scripts)) {
    current.scripts[script] = command.replaceAll('pnpm run', 'npm run')
  }
  assert.deepEqual(current, JSON.parse(checkedLegacy('package.json')))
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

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
const qualifiedWithForms = Object.freeze({
  ...qualified,
  'package.json':
    '70e39547513373589874d36d22dbbf2e0c881b5a6538afef39adf489429fff6d',
  'pnpm-lock.yaml':
    'd7af6dc80808619ca2d0c241d2c58d6222f4a7215e52a74a0b5a29c9002ff212',
})
const qualifiedWithReactDomTypes = Object.freeze({
  ...qualifiedWithForms,
  'package.json':
    'f8505cfc3e24c4ba67beaa7f977686d0cdbdfeeb7a025ac0211d37cc573037c5',
  'pnpm-lock.yaml':
    '588eafccdc180cc062a2e7d999f240b90657e90b808e7f760e4a1f4396f23a82',
})
const REACT_DOM_TYPES = '@types/react-dom'
const qualifiedTest = Buffer.from(
  '"test": "pnpm run build:ui && node --test tests/*.test.mjs"',
)
const preloadedTest = Buffer.from(
  '"test": "pnpm run build:ui && node --import ./scripts/register-browser-modules.mts --test tests/*.test.mjs"',
)
const discoveredTest = Buffer.from(
  '"test": "pnpm run build:ui && node --test \'tests/*.test.{mjs,mts}\'"',
)
const preloadedDiscoveredTest = Buffer.from(
  '"test": "pnpm run build:ui && node --import ./scripts/register-browser-modules.mts --test \'tests/*.test.{mjs,mts}\'"',
)
const upgradedTestTools = Object.freeze({
  'playwright-core': ['1.56.1', '1.65.2'],
})
const addedDependencies = Object.freeze({ zod: '4.6.7' })
const formDependencies = Object.freeze({
  '@hookform/resolvers': '7.0.26',
  'react-hook-form': '7.94.0',
})
const standardSchemaTypes = '@standard-schema/spec'
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

function checkedLegacy(file) {
  const [snapshot, expected] = historical[file]
  const bytes = readFileSync(new URL(snapshot, import.meta.url))
  assert.equal(sha256(bytes), expected, snapshot)
  return bytes
}

const renamedScriptCommands = [
  [
    '"audit:era": "node scripts/era-bridge/cli.mts audit ../Third-Upgrade-Mod-Full outputs/era-bridge-audit.json"',
    '"audit:era": "node scripts/era-bridge/cli.mjs audit ../Third-Upgrade-Mod-Full outputs/era-bridge-audit.json"',
  ],
  [
    '"build:ui": "node scripts/build-ui-cli.mts"',
    '"build:ui": "node scripts/build-ui.mjs"',
  ],
  [
    '"prepare:web": "node scripts/prepare-web.mts"',
    '"prepare:web": "node scripts/prepare-web.mjs"',
  ],
  [
    '"install:ui-hook": "node scripts/install-ui-hook.mts"',
    '"install:ui-hook": "node scripts/install-ui-hook.mjs"',
  ],
  [
    '"package:web": "pnpm run prepare:web && pnpm run build:web && pnpm run verify:web && node scripts/package-site.mts"',
    '"package:web": "pnpm run prepare:web && pnpm run build:web && pnpm run verify:web && node scripts/package-site.mjs"',
  ],
  [
    '"pack:game-data": "node scripts/pack-game-data.mts"',
    '"pack:game-data": "node scripts/pack-game-data.mjs"',
  ],
]

function normalizeCommand(bytes, command, legacy) {
  const offset = bytes.indexOf(command)
  if (offset < 0) return bytes

  return Buffer.concat([
    bytes.subarray(0, offset),
    legacy,
    bytes.subarray(offset + command.length),
  ])
}

function qualifiedManifest(root) {
  let bytes = readFileSync(join(root, 'package.json'))
  for (const command of [
    preloadedTest,
    discoveredTest,
    preloadedDiscoveredTest,
  ]) {
    bytes = normalizeCommand(bytes, command, qualifiedTest)
  }
  for (const [command, legacy] of renamedScriptCommands) {
    bytes = normalizeCommand(bytes, Buffer.from(command), Buffer.from(legacy))
  }

  return bytes
}

function assertQualifiedRoot(root) {
  assert(
    !existsSync(join(root, 'package-lock.json')),
    'mixed active package managers',
  )
  const manifest = qualifiedManifest(root)
  const manifestHash = sha256(manifest)
  const hasReactDomTypes =
    manifestHash === qualifiedWithReactDomTypes['package.json']
  const usesForms =
    hasReactDomTypes || manifestHash === qualifiedWithForms['package.json']
  const formsFiles = usesForms ? qualifiedWithForms : qualified
  const expectedFiles = hasReactDomTypes
    ? qualifiedWithReactDomTypes
    : formsFiles

  for (const [file, hash] of Object.entries(expectedFiles)) {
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
  const dependencyAdditions = usesForms
    ? { ...addedDependencies, ...formDependencies }
    : addedDependencies
  for (const [name, version] of Object.entries(dependencyAdditions)) {
    assert(!Object.hasOwn(legacy.dependencies, name), name)
    assert.equal(current.dependencies[name], version, name)
    delete current.dependencies[name]
  }
  if (usesForms) {
    assert(!Object.hasOwn(legacy.devDependencies, standardSchemaTypes))
    assert.equal(current.devDependencies[standardSchemaTypes], '1.1.0')
    delete current.devDependencies[standardSchemaTypes]
  }

  if (hasReactDomTypes) {
    assert(!Object.hasOwn(legacy.devDependencies, REACT_DOM_TYPES))
    assert.equal(current.devDependencies[REACT_DOM_TYPES], '19.3.0')
    delete current.devDependencies[REACT_DOM_TYPES]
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

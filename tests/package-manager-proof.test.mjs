import assert from 'node:assert/strict'
import {
  appendFileSync,
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { assertHistoricalPackageBinding } from './fixtures/package-manager-proof/verify.mjs'

const original =
  '2fb83832a1ab1e038fec42e6997f2521a1fe832103fa58c639e903cf713593bb'
const lock = '6d765b0bba6944ee8d6db419146b527cebb8bac8ef3dee688527ac137c223290'

test('historical package proof requires both original and qualified replacement fingerprints', () => {
  assert(assertHistoricalPackageBinding('package.json', original))
  assert(assertHistoricalPackageBinding('package-lock.json', lock))
  assert.throws(() =>
    assertHistoricalPackageBinding('package.json', '0'.repeat(64)),
  )
  assert.equal(
    assertHistoricalPackageBinding('unrelated.json', original),
    false,
  )
})

test('package proof rejects a changed lock or mixed active managers', () => {
  const directory = mkdtempSync(join(tmpdir(), 'package-proof-'))
  try {
    assert.equal(
      assertHistoricalPackageBinding('package.json', original, directory),
      false,
    )
    for (const file of [
      'package.json',
      'pnpm-lock.yaml',
      'pnpm-workspace.yaml',
    ]) {
      copyFileSync(file, join(directory, file))
    }
    assert(assertHistoricalPackageBinding('package.json', original, directory))
    appendFileSync(join(directory, 'pnpm-lock.yaml'), '\n')
    assert.throws(() =>
      assertHistoricalPackageBinding('package.json', original, directory),
    )
    copyFileSync('pnpm-lock.yaml', join(directory, 'pnpm-lock.yaml'))
    copyFileSync('package.json', join(directory, 'package-lock.json'))
    assert.throws(() =>
      assertHistoricalPackageBinding('package.json', original, directory),
    )
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('package proof admits the exact browser-module preload in the existing test command', () => {
  const directory = mkdtempSync(join(tmpdir(), 'package-preload-proof-'))
  const fixture = join(directory, 'package.json')
  const preload = '--import ./scripts/register-browser-modules.mts '
  const scopedGlob = String.raw`\"tests/*.test.m[jt]s\"`
  const manifest = readFileSync('package.json', 'utf8')
    .replace(preload, '')
    .replace(scopedGlob, 'tests/*.test.mjs')
  const registered = manifest.replace(
    'node --test',
    'node ' + preload + '--test',
  )
  const bothExtensions = registered.replace('tests/*.test.mjs', scopedGlob)
  const typedOnly = bothExtensions.replace('m[jt]s', 'mts')
  const unrelated = registered.replace(
    'node ' + preload,
    'node --trace-warnings ' + preload,
  )

  try {
    assert.notEqual(registered, manifest)

    for (const file of ['pnpm-lock.yaml', 'pnpm-workspace.yaml'])
      copyFileSync(file, join(directory, file))

    writeFileSync(fixture, manifest)

    assert(assertHistoricalPackageBinding('package.json', original, directory))

    writeFileSync(fixture, registered)

    assert(assertHistoricalPackageBinding('package.json', original, directory))

    writeFileSync(fixture, bothExtensions)

    assert(assertHistoricalPackageBinding('package.json', original, directory))

    writeFileSync(fixture, typedOnly)

    assert.throws(() =>
      assertHistoricalPackageBinding('package.json', original, directory),
    )

    writeFileSync(fixture, unrelated)

    assert.throws(
      () => assertHistoricalPackageBinding('package.json', original, directory),
      { code: 'ERR_ASSERTION', message: /^package\.json/u },
    )
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

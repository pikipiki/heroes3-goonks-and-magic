import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  validateOblivion,
  validateOblivionEvidence,
  OBLIVION_NATIVE_CONTROLS,
  SOURCE_OBLIVION_CONTRACT,
} from '../scripts/era-bridge/artifacts/oblivion.mjs'
declare const Object: Pick<ObjectConstructor, 'keys' | 'fromEntries'> & {
  entries(value: object): [string, unknown][]
}
declare const JSON: Pick<JSON, 'stringify'> & { parse(text: Buffer): unknown }
const read = (p: string): unknown => JSON.parse(fs.readFileSync(p)),
  sha = (b: Buffer): string =>
    crypto.createHash('sha256').update(b).digest('hex')
test('An incomplete native review cannot activate or partially write the Ring', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-oblivion-gate-'))
  try {
    fs.mkdirSync(dir + '/mod/tum-era', { recursive: true })
    fs.mkdirSync(dir + '/report')
    const original = JSON.stringify({ artifacts: [] })
    fs.writeFileSync(dir + '/mod/tum-era/mod.json', original)
    const controls = Object.fromEntries(
      OBLIVION_NATIVE_CONTROLS.slice(1).map((name) => [
        name,
        { passed: true, engineSHA256: 'a'.repeat(64) },
      ]),
    )
    fs.writeFileSync(
      dir + '/report/native-oblivion.json',
      JSON.stringify({
        passed: true,
        contract: SOURCE_OBLIVION_CONTRACT,
        controls,
        pendingNativeControls: [],
      }),
    )
    const run = spawnSync(
      process.execPath,
      [
        path.resolve(
          'scripts/era-bridge/artifacts/install-reviewed-oblivion.mjs',
        ),
        dir + '/candidate',
        dir + '/report',
      ],
      { cwd: dir, encoding: 'utf8' },
    )
    assert.notEqual(run.status, 0)
    assert.match(run.stderr, /All16 matching native/)
    assert.equal(
      fs.readFileSync(dir + '/mod/tum-era/mod.json', 'utf8'),
      original,
    )
    assert(!fs.existsSync(dir + '/mod/tum-era/content'))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('Installed Ring uses the complete tested definition and the pinned original assets', () => {
  const root = 'mod/tum-era/',
    manifest = read(root + 'mod.json')
  if (manifest === null || typeof manifest !== 'object') {
    throw new Error('Invalid manifest')
  }
  if (!('artifacts' in manifest)) {
    throw new Error('Invalid artifacts')
  }
  if (!(manifest.artifacts instanceof Array)) {
    throw new Error('Invalid artifact list')
  }
  assert(manifest.artifacts.includes('config/reviewed-oblivion-artifact.json'))
  validateOblivion(
    read(root + 'content/config/era-oblivion-artifact-service.json'),
  )
  const source = read(
      'outputs/wog-priorities-0.4.147/oblivion-source-review.json',
    ),
    proof: unknown = validateOblivionEvidence(
      read('outputs/wog-priorities-0.4.147/native-oblivion.json'),
    )
  if (proof === null || typeof proof !== 'object') {
    throw new Error('Invalid proof')
  }
  if (!('definitionSHA256' in proof)) {
    throw new Error('Invalid definitionSHA256')
  }
  if (source === null || typeof source !== 'object') {
    throw new Error('Invalid source')
  }
  if (!('definitionSHA256' in source)) {
    throw new Error('Invalid definitionSHA256')
  }
  if (!('assetSHA256' in source)) {
    throw new Error('Invalid assetSHA256')
  }
  if (source.assetSHA256 === null || typeof source.assetSHA256 !== 'object') {
    throw new Error('Invalid source.assetSHA256')
  }
  if (!('sourceException' in source)) {
    throw new Error('Invalid sourceException')
  }
  if (typeof source.sourceException !== 'string') {
    throw new Error('Invalid source exception')
  }
  assert.equal(
    sha(
      Buffer.from(
        JSON.stringify(
          read(root + 'content/config/reviewed-oblivion-artifact.json'),
        ),
      ),
    ),
    proof.definitionSHA256,
  )
  assert.equal(source.definitionSHA256, proof.definitionSHA256)
  assert.equal(Object.keys(source.assetSHA256).length, 4)
  for (const [name, hash] of Object.entries(source.assetSHA256)) {
    if (typeof hash !== 'string') {
      throw new Error('Missing asset hash')
    }
    assert.equal(sha(fs.readFileSync(root + 'content/' + name)), hash, name)
  }
  assert.match(source.sourceException, /not implemented/)
})

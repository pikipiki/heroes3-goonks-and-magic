import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { dedupeLocalTestAssets } from '../../scripts/dedupe-local-test-assets.mjs'

const temporaryDirs = []

function makeTempDir() {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-dedupe-'))
  temporaryDirs.push(dir)
  return dir
}

function sha(content) {
  return crypto.createHash('sha256').update(content).digest('hex')
}

function writeSnapshot(root, name, payload, extraSite = false) {
  const snap = path.join(root, name)
  const hash = sha(payload)
  const binPath = path.join(snap, 'assets/base', `${hash}.bin`)
  nodeFs.mkdirSync(path.dirname(binPath), { recursive: true })
  nodeFs.writeFileSync(binPath, payload)
  nodeFs.writeFileSync(path.join(snap, 'assets/ignored.txt'), 'skip')
  if (extraSite) {
    const wasm = Buffer.from('wasm-bytes')
    const wasmHash = sha(wasm).slice(0, 16)
    nodeFs.writeFileSync(path.join(snap, `vcmiclient.${wasmHash}.wasm`), wasm)
    nodeFs.writeFileSync(path.join(snap, 'index.html'), '<html></html>')
    nodeFs.mkdirSync(path.join(snap, 'web'), { recursive: true })
    nodeFs.writeFileSync(path.join(snap, 'web/app.mjs'), 'export const one = 1')
  }
  return { snap, hash, binPath }
}

afterEach(() => {
  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('deduplicates release snapshots in dry-run and apply modes including site files', () => {
  const root = makeTempDir()
  const payload = Buffer.from('shared-asset-bytes')
  writeSnapshot(root, 'release1', payload, true)
  writeSnapshot(root, 'release2a', payload, true)
  nodeFs.mkdirSync(path.join(root, 'other-dir'))
  nodeFs.mkdirSync(path.join(root, 'release3'))

  const progress = []
  const dryRun = dedupeLocalTestAssets(root, {
    apply: false,
    includeSiteFiles: true,
    onProgress: (rep) => progress.push(rep),
  })
  expect(dryRun.snapshots).toBe(2)
  expect(dryRun.duplicateFiles).toBe(4)
  expect(dryRun.linkedFiles).toBe(0)
  expect(progress).toHaveLength(2)

  const applied = dedupeLocalTestAssets(root, {
    apply: true,
    includeSiteFiles: true,
  })
  expect(applied.linkedFiles).toBe(4)

  const secondPass = dedupeLocalTestAssets(root, {
    apply: true,
    includeSiteFiles: true,
  })
  expect(secondPass.alreadyShared).toBe(4)
  expect(secondPass.duplicateFiles).toBe(0)
})

it('rejects symlink roots and mismatched content or engine hashes', () => {
  const root = makeTempDir()
  const link = path.join(makeTempDir(), 'sym')
  nodeFs.symlinkSync(root, link)
  expect(() => dedupeLocalTestAssets(link)).toThrow(/real directory/)

  const badBin = makeTempDir()
  const badHash = 'a'.repeat(64)
  nodeFs.mkdirSync(path.join(badBin, 'release1/assets/packs'), {
    recursive: true,
  })
  nodeFs.writeFileSync(
    path.join(badBin, `release1/assets/packs/${badHash}.bin`),
    'corrupt',
  )
  expect(() => dedupeLocalTestAssets(badBin)).toThrow(/Content hash mismatch/)

  const badEngine = makeTempDir()
  nodeFs.mkdirSync(path.join(badEngine, 'release1/assets'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(badEngine, `release1/vcmiclient.${'0'.repeat(16)}.js`),
    'wrong-bytes',
  )
  expect(() =>
    dedupeLocalTestAssets(badEngine, { includeSiteFiles: true }),
  ).toThrow(/Content hash mismatch/)
})

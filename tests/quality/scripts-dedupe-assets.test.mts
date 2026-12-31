import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { dedupeLocalTestAssets } from '../../scripts/dedupe-local-test-assets.mjs'

import { required } from '../../src/browser/required-value.mts'

import type { DedupeReport } from '../../scripts/dedupe-local-test-assets.mjs'
import type { Stats, PathLike } from 'node:fs'

const temporaryDirs: string[] = []
const originalArgv = process.argv
const scriptPath = path.resolve(
  import.meta.dirname,
  '../../scripts/dedupe-local-test-assets.mjs',
)

function makeTempDir(): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-dedupe-'))

  temporaryDirs.push(dir)

  return dir
}

function sha(content: Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex')
}

function writeSnapshot(
  root: string,
  name: string,
  payload: Buffer,
  extraSite = false,
): { snap: string; hash: string; binPath: string } {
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
    nodeFs.writeFileSync(path.join(snap, 'web/notes.txt'), 'skip')
    nodeFs.symlinkSync(binPath, path.join(snap, 'web/linked.mjs'))
  }

  return { snap, hash, binPath }
}

function changeStatAtCall(
  file: string,
  call: number,
  change: (stat: Stats) => void,
): void {
  const readStat = nodeFs.lstatSync
  let count = 0

  vi.spyOn<
    { lstatSync: (target: PathLike, options?: undefined) => Stats },
    'lstatSync'
  >(nodeFs, 'lstatSync').mockImplementation((target, options) => {
    const stat = readStat(target, options)

    if (target === file && ++count === call) change(stat)

    return stat
  })
}

async function runCommand(args: string[]): Promise<void> {
  vi.resetModules()
  process.argv = [
    required(originalArgv[0], 'node executable'),
    scriptPath,
    ...args,
  ]
  await import('../../scripts/dedupe-local-test-assets.mjs')
}

afterEach(() => {
  vi.restoreAllMocks()
  process.argv = originalArgv

  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('deduplicates release snapshots in dry-run and apply modes including site files', () => {
  const root = makeTempDir()
  const payload = Buffer.from('shared-asset-bytes')

  writeSnapshot(root, 'release1', payload, true)
  writeSnapshot(root, 'release2a', payload, true)
  nodeFs.mkdirSync(path.join(root, 'other-dir'))
  nodeFs.mkdirSync(path.join(root, 'release3'))

  const progress: DedupeReport[] = []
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

it('skips an address that is no longer a file when it is checked', () => {
  const root = makeTempDir()
  const { binPath } = writeSnapshot(root, 'release1', Buffer.from('bytes'))

  changeStatAtCall(binPath, 1, (stat) => {
    stat.isFile = () => false
  })

  expect(dedupeLocalTestAssets(root)).toMatchObject({
    snapshots: 1,
    checkedFiles: 0,
  })
})

it('refuses files that change while they are read or replaced', () => {
  const change = (stat: Stats): void => {
    stat.mtimeMs += 1
  }

  const steps = [
    { name: 'release1', call: 2, message: /changed during verification/ },
    { name: 'release1', call: 3, message: /Canonical asset changed/ },
    { name: 'release2', call: 3, message: /changed before replacement/ },
  ]

  for (const { name, call, message } of steps) {
    const root = makeTempDir()
    const payload = Buffer.from('shared bytes')
    const paths = Object.fromEntries(
      ['release1', 'release2'].map((snapshot) => [
        snapshot,
        writeSnapshot(root, snapshot, payload).binPath,
      ]),
    )

    if (paths[name] === undefined) {
      throw new Error('Missing target file')
    }

    if (paths.release2 === undefined) {
      throw new Error('Missing second file')
    }

    changeStatAtCall(paths[name], call, change)

    expect(() => dedupeLocalTestAssets(root, { apply: true })).toThrow(message)

    vi.restoreAllMocks()

    expect(nodeFs.readdirSync(path.dirname(paths.release2))).toEqual([
      path.basename(paths.release2),
    ])
    expect(nodeFs.lstatSync(paths.release2).nlink).toBe(1)
  }
})

it('reports each snapshot and the total from the command line', async () => {
  const lines = vi
    .spyOn<{ log: (message: string) => void }, 'log'>(console, 'log')
    .mockImplementation(() => {})

  await expect(runCommand([])).rejects.toThrow(/Usage:/)

  const root = makeTempDir()
  const payload = Buffer.from('shared bytes')

  writeSnapshot(root, 'release1', payload)
  writeSnapshot(root, 'release2', payload)
  await runCommand([`--root=${root}`])

  const total: unknown = JSON.parse(
    required(lines.mock.lastCall, 'last output')[0],
  )

  if (total === null || typeof total !== 'object') {
    throw new Error('Invalid report')
  }

  expect(total).toMatchObject({ apply: false, snapshots: 2, duplicateFiles: 1 })
  expect(lines).toHaveBeenCalledTimes(3)

  const output = path.join(root, 'report.json')

  await runCommand([`--root=${root}`, '--apply', `--report=${output}`])

  const saved: unknown = JSON.parse(nodeFs.readFileSync(output, 'utf8'))

  expect(saved).toEqual({ ...total, apply: true, linkedFiles: 1 })
})

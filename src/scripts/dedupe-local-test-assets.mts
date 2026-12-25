import filesystem from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

interface StatLike {
  dev: number
  ino: number
  mode: number
  size: number
  mtimeMs: number
  ctimeMs: number
}

interface VerifiedInode {
  stat: StatLike
  hash: string
}

interface CanonicalEntry {
  file: string
  stat: StatLike
}

interface DedupeState {
  report: DedupeReport
  canonical: Map<string, CanonicalEntry>
  verifiedInodes: Map<string, VerifiedInode>
}

export interface DedupeReport {
  apply: boolean
  includeSiteFiles: boolean
  snapshots: number
  checkedFiles: number
  hashedFiles: number
  duplicateFiles: number
  alreadyShared: number
  linkedFiles: number
  duplicateBytes: number
}

const digestBuffer = Buffer.allocUnsafe(1024 * 1024)

const digest = (file: string): string => {
  const hash = crypto.createHash('sha256')
  const descriptor = filesystem.openSync(file, 'r')
  try {
    let count: number
    while (
      (count = filesystem.readSync(
        descriptor,
        digestBuffer,
        0,
        digestBuffer.length,
        null,
      ))
    ) {
      hash.update(digestBuffer.subarray(0, count))
    }
  } finally {
    filesystem.closeSync(descriptor)
  }

  return hash.digest('hex')
}

const unchanged = (first: StatLike, second: StatLike): boolean =>
  first.dev === second.dev &&
  first.ino === second.ino &&
  first.size === second.size &&
  first.mtimeMs === second.mtimeMs &&
  first.ctimeMs === second.ctimeMs

function* walk(dir: string): Generator<string> {
  for (const entry of filesystem.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(file)
    else if (entry.isFile()) yield file
  }
}

const collectSiteFiles = (
  snapshot: string,
  includeSiteFiles: boolean,
): string[] => {
  const shell: string[] = []
  if (!includeSiteFiles) return shell

  const web = path.join(snapshot, 'web')
  for (const item of filesystem.readdirSync(snapshot, {
    withFileTypes: true,
  })) {
    if (
      item.isFile() &&
      (/^(?:_headers|asset-manifest\.json|engine-build\.json|game\.html|index\.html|storage\.html|coi-serviceworker\.js|dialogs\.js|dosvcmi\.png|hosting-bootstrap\.mjs|mini-lz4\.js|opfs-worker\.js|vcmiclient\.js\.symbols)$/.test(
        item.name,
      ) ||
        /^vcmiclient(?:\.data)?\.[a-f0-9]{16}\.(?:js|data|wasm)$/.test(
          item.name,
        ))
    )
      shell.push(path.join(snapshot, item.name))
  }

  if (filesystem.existsSync(web) && filesystem.lstatSync(web).isDirectory()) {
    for (const file of walk(web)) {
      if (/\.(?:mjs|js|css|html|webp|png|bmp|svg|webmanifest)$/.test(file))
        shell.push(file)
    }
  }

  return shell
}

function contentAddress(assets: string, file: string): RegExpExecArray | null {
  const name = path.relative(assets, file).split(path.sep).join('/')

  return (
    /^(?:base|packs)\/([a-f0-9]{64})\.bin$/.exec(name) ||
    /^data\/([a-f0-9]{64})\/(?:Data|Maps|Mp3|Mods)\/.+/.exec(name)
  )
}

function hashOf(
  file: string,
  before: StatLike,
  inodeKey: string,
  { report, verifiedInodes }: DedupeState,
): string {
  const verified = verifiedInodes.get(inodeKey)
  if (verified && unchanged(verified.stat, before)) return verified.hash

  report.hashedFiles++

  return digest(file)
}

function checkNames(
  file: string,
  actualHash: string,
  address: RegExpExecArray | null,
) {
  const engine =
    /^vcmiclient(?:\.data)?\.([a-f0-9]{16})\.(?:js|data|wasm)$/.exec(
      path.basename(file),
    )
  const engineHash = engine?.[1]
  if (
    (address && actualHash !== address[1]) ||
    (engineHash !== undefined && !actualHash.startsWith(engineHash))
  )
    throw Error('Content hash mismatch: ' + file)
}

function shareFile(
  file: string,
  source: StatLike & { readonly path: string },
  after: StatLike,
  actualHash: string,
  { report, verifiedInodes }: DedupeState,
) {
  const temp = file + '.dedupe-' + crypto.randomUUID()
  try {
    filesystem.linkSync(source.path, temp)
    if (!unchanged(after, filesystem.lstatSync(file)))
      throw Error('Asset changed before replacement: ' + file)

    filesystem.renameSync(temp, file)
    verifiedInodes.set([source.dev, source.ino].join(':'), {
      stat: filesystem.lstatSync(file),
      hash: actualHash,
    })
    report.linkedFiles++
  } finally {
    if (filesystem.existsSync(temp)) filesystem.unlinkSync(temp)
  }
}

function processFile(
  file: string,
  address: RegExpExecArray | null,
  state: DedupeState,
) {
  const { report, canonical, verifiedInodes } = state
  const before = filesystem.lstatSync(file)
  if (!before.isFile()) return

  const inodeKey = [before.dev, before.ino].join(':')
  const actualHash = hashOf(file, before, inodeKey, state)
  checkNames(file, actualHash, address)
  const after = filesystem.lstatSync(file)
  if (!unchanged(before, after))
    throw Error('Asset changed during verification: ' + file)

  verifiedInodes.set(inodeKey, { stat: after, hash: actualHash })
  report.checkedFiles++
  const key = [before.dev, before.mode, before.size, actualHash].join(':')
  const first = canonical.get(key)
  if (!first) {
    canonical.set(key, { file, stat: after })

    return
  }

  const { dev, ino, mode, size, mtimeMs, ctimeMs } = filesystem.lstatSync(
    first.file,
  )
  if (
    dev !== first.stat.dev ||
    ino !== first.stat.ino ||
    size !== first.stat.size ||
    mtimeMs !== first.stat.mtimeMs
  )
    throw Error('Canonical asset changed: ' + first.file)

  if (ino === after.ino) {
    report.alreadyShared++

    return
  }

  report.duplicateFiles++
  report.duplicateBytes += before.size
  if (!report.apply) return

  const source = { path: first.file, dev, ino, mode, size, mtimeMs, ctimeMs }
  shareFile(file, source, after, actualHash, state)
}

function* snapshotFiles(assets: string, siteFiles: readonly string[]) {
  yield* walk(assets)
  yield* siteFiles
}

export function dedupeLocalTestAssets(
  root: string,
  {
    apply = false,
    includeSiteFiles = false,
    onProgress = () => {},
  }: {
    readonly apply?: boolean
    readonly includeSiteFiles?: boolean
    readonly onProgress?: (report: DedupeReport) => void
  } = {},
): DedupeReport {
  const resolvedRoot = path.resolve(root)
  if (filesystem.lstatSync(resolvedRoot).isSymbolicLink())
    throw Error('Snapshot root must be a real directory')

  const state: DedupeState = {
    report: {
      apply,
      includeSiteFiles,
      snapshots: 0,
      checkedFiles: 0,
      hashedFiles: 0,
      duplicateFiles: 0,
      alreadyShared: 0,
      linkedFiles: 0,
      duplicateBytes: 0,
    },
    canonical: new Map(),
    verifiedInodes: new Map(),
  }
  const entries = filesystem.readdirSync(resolvedRoot, { withFileTypes: true })
  entries.sort((first, second) => first.name.localeCompare(second.name))
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^release\d+[a-z]?$/.test(entry.name)) continue

    const assets = path.join(resolvedRoot, entry.name, 'assets')
    if (
      !filesystem.existsSync(assets) ||
      filesystem.lstatSync(assets).isSymbolicLink()
    )
      continue

    state.report.snapshots++
    const snapshot = path.dirname(assets)
    const shell = collectSiteFiles(snapshot, includeSiteFiles)
    const shellSet = new Set(shell)
    for (const file of snapshotFiles(assets, shell)) {
      const address = contentAddress(assets, file)
      if (address || shellSet.has(file)) processFile(file, address, state)
    }

    onProgress({ ...state.report })
  }

  return state.report
}

function runDedupe(args: readonly string[]): void {
  const rootPath = args.find((entry) => entry.startsWith('--root='))?.slice(7)
  if (!rootPath)
    throw Error(
      'Usage: node scripts/dedupe-local-test-assets.mjs --root=work/campaign-validation217 [--include-site-files] [--apply] [--report=/tmp/report.json]',
    )

  const report = dedupeLocalTestAssets(rootPath, {
    apply: args.includes('--apply'),
    includeSiteFiles: args.includes('--include-site-files'),
    onProgress: (progress) => console.log(JSON.stringify(progress)),
  })
  const output = args.find((entry) => entry.startsWith('--report='))?.slice(9)
  if (output)
    filesystem.writeFileSync(output, JSON.stringify(report, null, 2) + '\n')

  console.log(JSON.stringify(report))
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  runDedupe(process.argv.slice(2))
}

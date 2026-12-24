import crypto from 'node:crypto'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const texts = ['', 'a', 'abcd', 'heroes'.repeat(50)]
const digest = (text) => crypto.createHash('sha256').update(text).digest('hex')
const folders = [
  'release1',
  'release2',
  'release2b',
  'release10',
  'release',
  'Release3',
  'release4ab',
  'saves',
]
const siteFiles = [
  'index.html',
  '_headers',
  'asset-manifest.json',
  'opfs-worker.js',
  'vcmiclient.js.symbols',
  'private.json',
  'web/app.mjs',
  'web/deep/style.css',
  'web/deep/notes.txt',
]

function addressesFor(text, { pick }) {
  const hash = digest(text)
  return pick([
    `assets/base/${hash}.bin`,
    `assets/packs/${hash}.bin`,
    `assets/data/${hash}/Data/a.lod`,
    `assets/data/${hash}/Maps/sub/b.vmap`,
    `assets/data/${hash}/Saves/c.vsgm1`,
    `assets/base/${hash.toUpperCase()}.bin`,
    `assets/other/${hash}.bin`,
    `vcmiclient.${hash.slice(0, 16)}.js`,
    `vcmiclient.data.${hash.slice(0, 16)}.data`,
  ])
}

function drawPlan(random) {
  const { next, pick } = random
  return Array.from({ length: next(14) }, () => {
    const text = pick(texts)
    return {
      folder: pick(folders),
      name: next(3) ? addressesFor(text, random) : pick(siteFiles),
      text: next(45) ? text : 'damaged',
      linked: !next(5),
      mode: next(8) ? 0o644 : 0o600,
    }
  })
}

function plant(root, plan) {
  const planted = new Map()
  for (const { folder, name, text, linked, mode } of plan) {
    const file = path.join(root, folder, name)
    if (fs.existsSync(file)) continue
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const known = planted.get(text)
    if (linked && known) fs.linkSync(known, file)
    else {
      fs.writeFileSync(file, text)
      fs.chmodSync(file, mode)
    }
    planted.set(text, file)
  }
}

function describeTree(root) {
  const inodes = []
  return fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
    .map((file) => {
      const { ino, nlink, mode } = fs.lstatSync(file)
      if (!inodes.includes(ino)) inodes.push(ino)
      const text = fs.readFileSync(file, 'utf8')
      return [path.relative(root, file), inodes.indexOf(ino), nlink, mode, text]
    })
}

const runOn = (plan, options, shape) => (module) => {
  const parent = fs.realpathSync(
    fs.mkdtempSync(path.join(tmpdir(), 'dedupe-case-')),
  )
  const root = path.join(parent, 'snapshots')
  const progress = []
  const attempt = (target) => {
    try {
      const report = module.dedupeLocalTestAssets(target, {
        ...options,
        ...(options && { onProgress: (state) => progress.push(state) }),
      })
      return [JSON.stringify(report), report]
    } catch (error) {
      return [error.name, error.code, error.message.replaceAll(parent, 'ROOT')]
    }
  }
  try {
    fs.mkdirSync(root)
    plant(root, plan)
    if (shape === 'linked assets') {
      fs.mkdirSync(path.join(root, 'release7'))
      fs.symlinkSync(
        path.join(root, 'release1'),
        path.join(root, 'release7/assets'),
      )
    }
    if (shape === 'linked root') fs.symlinkSync(root, path.join(parent, 'link'))
    const target = shape === 'linked root' ? path.join(parent, 'link') : root
    return [attempt(target), attempt(target), progress, describeTree(root)]
  } finally {
    fs.rmSync(parent, { recursive: true, force: true })
  }
}

export default function* dedupeCases() {
  const random = createRandom(53)
  const { next, pick } = random
  yield [
    'absent folder',
    (module) =>
      module.dedupeLocalTestAssets(path.join(tmpdir(), 'no-such-snapshots')),
  ]
  for (let index = 0; index < 5_000; index++) {
    const plan = drawPlan(random)
    const options = pick([
      undefined,
      {},
      { apply: true },
      { apply: true, includeSiteFiles: true },
      { includeSiteFiles: true },
    ])
    const shape = next(20)
      ? 'plain'
      : pick(['linked root', 'linked assets', 'linked assets'])
    yield [JSON.stringify([plan, options, shape]), runOn(plan, options, shape)]
  }
}

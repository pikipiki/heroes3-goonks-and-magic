import crypto from 'node:crypto'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const names = [
  'Data/H3bitmap.lod',
  'Data/h3sprite.LOD',
  'Data/other.bin',
  'Data/.hidden',
  'Data/sub/a.txt',
  'Data/sub/.git/x',
  'Maps/000-Goonk.vmap',
  'Maps/été 1.h3m',
  'Maps/Sub/000-Goonk.vmap',
  'Mp3/music.ogg',
  'Saves/private.vsgm1',
]
const contents = ['', 'a', 'abcd', 'abcde', 'heroes'.repeat(9), 'zz'.repeat(8)]
const digest = (text) => crypto.createHash('sha256').update(text).digest('hex')

function inFolder(action) {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'base-game-case-'))
  const clean = (text) => String(text).replaceAll(root, 'ROOT')
  const attempt = (step) => {
    try {
      return step() ?? null
    } catch (error) {
      const known = /[éèê]|Morceau/.test(error.message)
      return [error.name, known ? clean(error.message) : (error.code ?? '')]
    }
  }
  try {
    return action(root, attempt)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

function plant(root, files) {
  for (const [name, text] of Object.entries(files)) {
    const target = path.join(root, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, text)
  }
}

const content = (root) =>
  fs.existsSync(root)
    ? fs
        .readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort()
        .map((file) => [
          path.relative(root, file),
          fs.readFileSync(file, 'hex'),
        ])
    : null

const roundTrip = (source, chunkSize, before, damage) => (module) =>
  inFolder((root, attempt) => {
    const [from, packed, out] = ['source', 'packed', 'out'].map((name) =>
      path.join(root, name),
    )
    plant(from, source)
    plant(out, before)
    plant(packed, { 'chunks/old.bin': 'old', 'chunks/notes.txt': 'kept' })
    if (damage === 'link')
      fs.symlinkSync(path.join(from, 'x'), path.join(from, 'link.bin'))
    const options = chunkSize ? [{ chunkSize }] : []
    const manifest = attempt(() =>
      module.packBaseGame(from, packed, ...options),
    )
    const written = content(packed)
    const [chunk] = fs
      .readdirSync(path.join(packed, 'chunks'))
      .filter((name) => /^[a-f0-9]{64}/.test(name))
    if (damage === 'bytes' && chunk)
      fs.writeFileSync(path.join(packed, 'chunks', chunk), 'xxxx')
    if (damage === 'absent' && chunk)
      fs.unlinkSync(path.join(packed, 'chunks', chunk))
    const visits = []
    const visited = attempt(() =>
      module.visitBaseGame(packed, (file, part, bytes) => {
        visits.push([file.path, part, bytes.toString('hex')])
      }),
    )
    const unpacked = attempt(() => module.unpackBaseGame(packed, out))
    return [manifest, written, visits, visited, unpacked, content(out)]
  })

const reading = (manifest) => (module) =>
  inFolder((root, attempt) => {
    plant(root, {
      'manifest.json': JSON.stringify(manifest),
      [`chunks/${digest('abcd')}.bin`]: 'abcd',
    })
    return [
      attempt(() => module.readBaseGame(root)),
      attempt(() => module.visitBaseGame(root, () => {})),
      attempt(() => module.unpackBaseGame(root, path.join(root, 'out'))),
      content(path.join(root, 'out')),
    ]
  })

function storedFile(random) {
  const chunk = () => ({
    offset: random.pick([0, 0, 0, 4, -1, undefined]),
    size: random.pick([4, 4, 4, 0, -1, 4 * 1024 * 1024 + 1]),
    hash: random.pick([
      digest('abcd'),
      digest('abcd'),
      digest('other'),
      'A'.repeat(64),
      '../x',
    ]),
  })
  return {
    path: random.pick([
      'Data/a.bin',
      'Data/a.bin',
      'Maps/sub/b',
      'Data/../x',
      'Data//x',
      'Data/./x',
      'Mods/x',
      '/Data/x',
      'Data/',
      undefined,
      7,
    ]),
    size: random.pick([4, 4, 4, 0, 8, -1, 1.5, null, undefined]),
    hash: random.pick([digest('abcd'), digest('abcd'), digest(''), undefined]),
    chunks: Array.from({ length: random.pick([0, 1, 1, 1, 2]) }, chunk),
  }
}

export default function* baseGameCases() {
  const random = createRandom(35)
  yield [
    'absent manifest',
    (module) =>
      inFolder((root, attempt) => attempt(() => module.readBaseGame(root))),
  ]
  for (let index = 0; index < 1_500; index++) {
    const files = Object.fromEntries(
      names
        .filter((_name, order) => random.next(order < 2 ? 12 : 2))
        .map((name) => [name, random.pick(contents)]),
    )
    const before = random.next(2)
      ? {}
      : Object.fromEntries(
          Object.entries(files)
            .filter(() => random.next(2))
            .map(([name, text]) => [name, random.pick([text, 'stale'])]),
        )
    const damage = random.pick([null, null, 'bytes', 'absent', 'link'])
    const size = random.pick([undefined, 1, 4, 5, 64])
    yield [
      JSON.stringify([files, before, damage, size]),
      roundTrip(files, size, before, damage),
    ]
  }
  for (let index = 0; index < 4_000; index++) {
    const manifest = {
      ...(random.next(4) ? { version: random.pick([1, 2, 'x']) } : {}),
      files: Array.from({ length: random.next(3) }, () => storedFile(random)),
    }
    yield [JSON.stringify(manifest), reading(manifest)]
  }
}

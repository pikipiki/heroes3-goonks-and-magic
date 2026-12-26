import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const names = [
  'a.json',
  'B.PNG',
  'c.txt',
  'c.txt.bak',
  '.hidden',
  'd.exe',
  'sub/a.json',
  'sub/deep/b.def',
  'sub',
  'sub/.git/x',
]
const kinds = ['file', 'file', 'file', 'file', 'file', 'folder', 'link']

function plant(folder, plan) {
  fs.mkdirSync(folder, { recursive: true })
  for (const { name, kind } of plan) {
    const target = path.join(folder, name)
    try {
      fs.mkdirSync(path.dirname(target), { recursive: true })
      if (kind === 'file') fs.writeFileSync(target, folder.at(-1) + name)
      else if (kind === 'folder') fs.mkdirSync(target)
      else fs.symlinkSync(path.join(folder, '..', 'elsewhere'), target)
    } catch (error) {
      if (!['EEXIST', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error
    }
  }
}

function listing(folder) {
  return fs
    .readdirSync(folder, { recursive: true })
    .sort()
    .map((name) => {
      const entry = fs.lstatSync(path.join(folder, name))
      return [
        name,
        entry.isSymbolicLink(),
        entry.isFile() ? fs.readFileSync(path.join(folder, name), 'utf8') : '',
      ]
    })
}

function attempt(root, action) {
  try {
    return action()?.map((name) => path.relative(root, name))
  } catch (error) {
    return [error.name, error.code, error.message.replaceAll(root, 'root')]
  }
}

const planOf = (random, size) =>
  Array.from({ length: random.next(size) }, () => ({
    name: random.pick(names),
    kind: random.pick(kinds),
  }))

function run(module, source, output, start) {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'mod-case-'))
  try {
    plant(path.join(root, 'elsewhere'), [{ name: 'x.txt', kind: 'file' }])
    plant(path.join(root, 'source'), source)
    if (output.length) plant(path.join(root, 'output'), output)
    const from = path.join(root, start)
    const listed = attempt(root, () => module.listModAssets(from))
    const copied = attempt(root, () =>
      module.copyModAssets(from, path.join(root, 'output')),
    )
    return [listed, copied, listing(root)]
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

export default function* modAssetsCases() {
  const random = createRandom(26)
  for (let index = 0; index < 1500; index++) {
    const source = planOf(random, 6)
    const output = planOf(random, 4)
    const start = index % 25 ? 'source' : 'source/a.json'
    yield [
      JSON.stringify([source, output, start]),
      (module) => run(module, source, output, start),
    ]
  }
}

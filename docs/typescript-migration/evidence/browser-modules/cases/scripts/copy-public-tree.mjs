import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

function listing(folder) {
  return fs
    .readdirSync(folder, { recursive: true })
    .sort()
    .map((name) => {
      const entry = fs.lstatSync(path.join(folder, name))
      const kind = entry.isSymbolicLink() ? 'link' : entry.isDirectory()
      return [
        name,
        kind,
        entry.isFile() ? fs.readFileSync(path.join(folder, name), 'utf8') : '',
      ]
    })
}

function plant(folder, plan) {
  fs.mkdirSync(folder, { recursive: true })
  for (const { name, kind } of plan) {
    const target = path.join(folder, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    if (kind === 'file') fs.writeFileSync(target, name)
    else if (kind === 'folder') fs.mkdirSync(target, { recursive: true })
    else fs.symlinkSync(path.join(folder, '..', kind), target)
  }
}

const kinds = ['file', 'file', 'folder', 'original', 'original/x', 'missing']

function planOf(random, prefix) {
  return Array.from({ length: random.next(6) }, (_empty, index) => ({
    name: `${random.pick(['', 'a/', 'a/b/'])}${prefix}${index}`,
    kind: random.pick(kinds),
  }))
}

export default function* copyPublicTreeCases() {
  const random = createRandom(20)
  for (let index = 0; index < 400; index++) {
    const source = planOf(random, 'n')
    const output = planOf(random, random.pick(['n', 'o']))
    yield [
      JSON.stringify([source, output]),
      (module) => {
        const root = fs.mkdtempSync(path.join(tmpdir(), 'copy-case-'))
        try {
          plant(path.join(root, 'original'), [{ name: 'x', kind: 'file' }])
          plant(path.join(root, 'source'), source)
          plant(path.join(root, 'output'), output)
          let failure = null
          try {
            module.copyPublicTree(
              path.join(root, 'source'),
              path.join(root, 'output'),
            )
          } catch (error) {
            failure = [error.name, error.code]
          }
          return [failure, listing(root)]
        } finally {
          fs.rmSync(root, { recursive: true, force: true })
        }
      },
    ]
  }
}

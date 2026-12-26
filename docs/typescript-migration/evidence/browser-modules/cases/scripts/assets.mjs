import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const chunk = 4 * 1024 * 1024
const folders = ['Data', 'Maps', 'Mp3', 'Mods', 'Other']
const names = [
  'a.bin',
  'B.bin',
  'é.txt',
  'map 1#?.vmap',
  '100%.def',
  '.hidden',
  'sub/a.bin',
  'sub/deep/z.bin',
  'sub/.git/x',
  'Sub2/a.bin',
]
const sizes = [0, 1, chunk - 1, chunk, chunk + 1, 2 * chunk + 7]

function plant(root, plan) {
  for (const { name, text, link } of plan) {
    const target = path.join(root, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    if (link) fs.symlinkSync(path.join(root, 'elsewhere'), target)
    else fs.writeFileSync(target, text)
  }
}

function inFolder(action) {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'assets-case-'))
  try {
    return action(root)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

const describeSize = (size) => (module) =>
  inFolder((root) => {
    const file = path.join(root, 'large.bin')
    const bytes = Buffer.alloc(size, 'heroes')
    fs.writeFileSync(file, bytes)
    const first = module.describeFile(file)
    const again = module.describeFile(file) === first
    fs.writeFileSync(file, Buffer.concat([bytes, Buffer.from('x')]))
    return [first, again, module.describeFile(file)]
  })

export default function* assetCases() {
  yield ['chunk size', (module) => module.CHUNK_SIZE]
  yield [
    'missing file',
    (module) =>
      inFolder((root) => {
        try {
          return module.describeFile(path.join(root, 'absent'))
        } catch (error) {
          return error.code
        }
      }),
  ]
  for (const size of sizes) yield [`size ${size}`, describeSize(size)]
  const random = createRandom(28)
  for (let index = 0; index < 1500; index++) {
    const plan = folders.flatMap((folder) =>
      names
        .filter(() => !random.next(3))
        .map((name) => ({
          name: `${folder}/${name}`,
          text: random.text('ab', 6),
          link: !random.next(12),
        })),
    )
    const options = random.pick([
      undefined,
      {},
      { includeBase: true },
      { includeBase: false },
      { includeBase: undefined },
    ])
    yield [
      JSON.stringify([plan, options]),
      (module) =>
        inFolder((root) => {
          plant(root, plan)
          const manifest = module.makeManifest(root, options)
          return [manifest, Object.keys(manifest.files[0] ?? {})]
        }),
    ]
  }
}

import crypto from 'node:crypto'
import { createRandom } from '../../inputs.mjs'

const digest = (bytes) =>
  crypto.createHash('sha256').update(bytes).digest('hex')

function assets(random) {
  const contents = new Map()
  const files = Array.from({ length: random.next(12) }, (_empty, index) => {
    const bytes = Buffer.from(random.text('ab', 6))
    const name = `${random.pick(['Mods/a/', 'Mods/b/', 'Data/'])}${index}${random.pick(['', '.png', '.PNG', '.json'])}`
    contents.set(name, bytes)
    const hash = random.next(12) ? digest(bytes) : undefined
    const chunk = { offset: 0, size: bytes.length, hash }
    return {
      path: name,
      size: bytes.length,
      hash,
      ...(random.next(8) ? { url: `/individual/${index}` } : {}),
      chunks: random.next(10) ? [chunk] : [chunk, { ...chunk }],
    }
  })
  return { contents, files }
}

export default function* assetPackCases() {
  const random = createRandom(19)
  for (let index = 0; index < 30000; index++) {
    const { contents, files } = assets(random)
    const options = random.pick([
      undefined,
      {},
      { limit: 3 },
      { maxSize: 5 },
      { maxSize: 1 },
      { limit: 4, maxSize: 8, include: (file) => file.path.includes('b/') },
      { include: () => true },
    ])
    const shared = random.next(2)
    yield [
      JSON.stringify([files, options]),
      (module) => {
        const copies = structuredClone(files)
        const written = []
        const first = shared ? module.deduplicateAssetURLs(copies) : null
        const packs = module.packSmallAssets(
          copies,
          (file) => contents.get(file.path),
          (url, bytes) => written.push([url, bytes.toString()]),
          options,
        )
        return [first, packs, written, copies]
      },
    ]
  }
}

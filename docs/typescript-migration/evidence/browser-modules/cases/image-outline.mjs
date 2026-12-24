import { createRandom } from '../inputs.mjs'
import { createCanvas } from '../scene-inputs.mjs'

const crops = [undefined, null, null, [0.25, 0.5, 0.5, 0.4], [0, 0, 1, 1]]
const colors = [undefined, undefined, '#00ff00', '']

export default function* imageOutlineCases() {
  const random = createRandom(52)
  for (let index = 0; index < 5000; index++) {
    const pictures = Array.from({ length: 2 }, () => ({
      width: 20 + random.next(90),
      height: 20 + random.next(90),
      ...random.pick([
        {},
        { naturalWidth: 0, naturalHeight: 0 },
        { naturalWidth: 256, naturalHeight: 128 },
      ]),
    }))
    const calls = Array.from({ length: 4 }, () => [
      random.pick(pictures),
      ...Array.from({ length: 4 }, () => random.next(300) - 50),
      random.pick(colors),
      random.pick(crops),
    ])
    yield [
      `outline ${index}`,
      (module) => {
        const log = []
        globalThis.document = {
          createElement(tag) {
            log.push(['create', tag])
            return { getContext: (kind) => (log.push(kind), createCanvas(log)) }
          },
        }
        try {
          for (const call of calls)
            log.push(module.paintBuildingOutline(createCanvas(log), ...call))
          return log
        } finally {
          delete globalThis.document
        }
      },
    ]
  }
}

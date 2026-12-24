import { createRandom, oddValues, sample } from '../inputs.mjs'

export default function* previewSourceCases() {
  const random = createRandom(11)
  const identifiers = [...oddValues, 3, 4, 'k1', 'k2']
  const fields = { id: identifiers, previewKey: identifiers }
  const sources = [undefined, null, new Map(), new Set([1, 'k1', null])]
  sources.push(
    new Map([
      ['k2', {}],
      [3, {}],
      [undefined, {}],
    ]),
  )
  for (let index = 0; index < 10000; index++) {
    const units = random.next(12)
      ? Array.from({ length: random.next(8) }, (_unit, order) => ({
          ...sample(fields, random),
          order,
        }))
      : random.pick([undefined, null])
    const uploaded = random.pick(sources)
    yield [
      `previews ${index}`,
      (module) => {
        const sorted = module.fortPreviewSources(units, uploaded)
        return [
          sorted,
          sorted === units,
          sorted.map((unit) => units?.indexOf(unit)),
        ]
      },
    ]
  }
}

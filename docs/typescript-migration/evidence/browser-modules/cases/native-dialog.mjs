import { createRandom, oddValues, sample } from '../inputs.mjs'

const positions = [0, 1, 5, 12, 22, 44, 60, 203, 400, 513, -6, -22, 0.5, 33.25]
const sizes = [44, 45, 64, 100, 200, 320, 390, 690, 844, 30, 20, 0]
const scales = [1, 0.5, 0.43, 1.25, 2, 3, 0, -1]
const withOdd = (values, random) =>
  random.next(12) ? values : [...values, ...oddValues]

function geometry(random) {
  const rect = {
    x: withOdd(positions, random),
    y: withOdd(positions, random),
    w: withOdd(sizes, random),
    h: withOdd(sizes, random),
  }
  const layout = {
    x: withOdd(positions, random),
    y: withOdd(positions, random),
    dx: withOdd(positions, random),
    dy: withOdd(positions, random),
    scale: withOdd(scales, random),
  }
  const complete = (fields) =>
    Object.fromEntries(
      Object.entries(fields).map(([name, values]) => [
        name,
        random.pick(values),
      ]),
    )
  const build = random.next(10) ? complete : (fields) => sample(fields, random)
  return [build(rect), build(layout)]
}

function* states() {
  for (const state of [...oddValues, {}, []])
    yield [
      `state ${String(state)}`,
      (module) => [
        module.canCloseTavern(state),
        module.nativeCloseTarget(state, {}, 390, 600),
      ],
    ]
  for (const rect of [...oddValues, {}])
    for (const layout of [...oddValues, {}])
      yield [
        `rect ${String(rect)} layout ${String(layout)}`,
        (module) => module.nativeDialogTarget(rect, layout, 390, 600),
      ]
}

export default function* nativeDialogCases() {
  yield* states()
  const random = createRandom(11)
  for (let index = 0; index < 200000; index++) {
    const [rect, layout] = geometry(random)
    const width = random.pick(withOdd(sizes, random))
    const height = random.pick(withOdd(sizes, random))
    const state = {
      mode: random.pick(['dialog', 'dialog', 'dialog', 'town', undefined]),
      dialogKind: random.pick(['tavern', 'tavern', 'confirmation', null]),
      dialogCloseRect: random.next(20) ? rect : random.pick(oddValues),
    }
    yield [
      JSON.stringify([state, layout, width, height]),
      (module) => [
        module.canCloseTavern(state),
        module.nativeCloseTarget(state, layout, width, height),
        module.nativeDialogTarget(rect, layout, width, height),
        state,
        layout,
      ],
    ]
  }
}

import { createRandom } from '../../../inputs.mjs'

const groups = [0, 0, 1, 2, 2, 2, 12, 15, 18, 20, 21, 22, '2']
const animations = ['goonk/a.def', 'GOONK/A.def', 'b.def', 'é.def', 'z', 'B2']

function drawPose({ next, pick }) {
  const pose = [
    next(40) ? pick(groups.slice(0, -1)) : pick(groups),
    next(5),
    ...Array.from({ length: 6 }, () => 1 + next(200)),
  ]
  if (!next(60)) pose[pick([2, 4, 5, 7])] = pick([0, -3, 1.5, null, NaN])
  if (!next(60)) pose.length = pick([0, 7])
  if (!next(60)) pose.push(3)
  return pose
}

function drawRecord(random, order) {
  const { next, pick } = random
  const crops = Array.from({ length: 1 + next(9) }, () => drawPose(random))
  return {
    key: `unit${order}`,
    animation: pick(animations),
    nativeCrops: next(40) ? crops : pick([[], null, undefined]),
    ...(next(40) ? {} : { error: pick(['broken', '', null]) }),
    ...(next(2) ? { frameHashes: { [next(3)]: [next(99), next(99)] } } : {}),
  }
}

export default function* previewFocusCases() {
  const random = createRandom(47)
  const { next, pick } = random
  for (let index = 0; index < 20_000; index++) {
    const records = Array.from({ length: next(6) }, (_record, order) =>
      drawRecord(random, order),
    )
    yield [
      JSON.stringify(records),
      (module) => {
        const given = structuredClone(records)
        const focus = module.previewFocus(given)
        return [JSON.stringify(focus), focus, given]
      },
    ]
  }
  for (let index = 0; index < 2_000; index++) {
    const entry = {
      reference: [next(9), next(9), pick([0, 1, next(300)]), next(300)],
    }
    const sizes = pick([[], [undefined, 80], [next(400)], [next(400), 50]])
    yield [
      JSON.stringify([entry, sizes]),
      (module) => module.referenceScale(entry, ...sizes),
    ]
  }
}

import { describe, onStage, series } from '../dom-inputs.mjs'
import { createRandom, oddValues } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const sizes = [0, 1, 511, 1023, 1024, 1536, 1048575, 1048576, 2097152, 7.3e9]
const names = ['Data/H3bitmap.lod', 'one.txt', '<b>"x"&\'.lod', 'a/', '']

function createProgress({ next, pick }) {
  const file = () => ({
    file: pick(names),
    size: pick(sizes),
    loaded: pick(sizes),
    speed: pick(sizes) + next(1000) / 7,
    state: pick(['download', 'verify', 'write', 'unpack', undefined]),
  })
  return {
    phase: pick(['download', 'save', 'ready', undefined]),
    percent: next(10001) / 100,
    loaded: pick(sizes),
    totalBytes: pick(sizes),
    speed: pick(sizes),
    remaining: next(20000),
    total: next(20000),
    reused: pick([0, 1, 12345]),
    active: Array.from({ length: next(4) }, file),
  }
}

async function play(module, seed) {
  const random = createRandom(seed)
  const frames = []
  const restore = stubGlobals({
    requestAnimationFrame: (action) => frames.push(action),
  })
  try {
    return await onStage('<p>Old</p>', async (stage) => {
      const show = module.createLoadingView(stage)
      const journal = [describe(stage)]
      for (let step = 0; step < 8; step++) {
        if (random.next(3)) show(createProgress(random))
        else frames.shift()?.()
        await settle()
        await settle()
        journal.push(frames.length, describe(stage))
      }
      return journal
    })
  } finally {
    restore()
  }
}

export default function* loadingCases() {
  const { next } = createRandom(5)
  const values = Array.from({ length: 2000 }, () => next(4e9) / (1 + next(99)))
  for (const value of [...sizes, ...oddValues, ...values])
    yield [`size ${String(value)}`, (module) => module.formatBytes(value)]
  yield* series(500, play)
}

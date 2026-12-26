import castle from '../../../../../web/castle-hd-portraits-data.mjs'
import faction from '../../../../../web/faction-hd-portraits-data.mjs'
import goonk from '../../../../../web/goonk-hd-portraits-data.mjs'
import { combinations, createRandom, oddValues } from '../inputs.mjs'

const keys = [
  ...Object.keys(castle),
  ...Object.keys(faction),
  ...Object.keys(goonk).flatMap((key) => [
    key,
    `goonk:${key}`,
    `GOONK:${key.toUpperCase()}`,
    `goonk:mod:${key}`,
    `core:${key}`,
  ]),
  'core:unknown',
  'goonk:',
  ':',
  'constructor',
  ...oddValues,
]
const units = [undefined, null, {}, ...keys.map((key) => ({ key }))]
const pictureStates = [
  [false, 0],
  [true, 0],
  [true, 640],
]

async function withPictures(state, action) {
  const { Image: nativeImage, window: nativeWindow } = globalThis
  const journal = []
  globalThis.window = {
    dispatchEvent: (event) => journal.push(event.type),
  }
  globalThis.Image = class {
    [Symbol.for('nodejs.util.inspect.custom')]() {
      return `Image ${this.source}`
    }
    set src(value) {
      this.source = value.split('/web/')[1]
      journal.push(this.source)
    }
    get complete() {
      return state.complete
    }
    get naturalWidth() {
      return state.width
    }
    decode() {
      return this.source.includes('late')
        ? Promise.reject(new Error('decode'))
        : Promise.resolve()
    }
  }
  try {
    const result = action()
    await new Promise((resolve) => setImmediate(resolve))
    return [result, journal, globalThis.window.goonkPortraitVersion]
  } finally {
    globalThis.Image = nativeImage
    globalThis.window = nativeWindow
    if (!nativeImage) delete globalThis.Image
    if (!nativeWindow) delete globalThis.window
  }
}

function paint(module, portrait, size) {
  const calls = []
  const context = new Proxy(
    { drawImage: (...values) => calls.push(values) },
    { set: (_, name, value) => calls.push([name, value]) },
  )
  return [module.paintHDCreature(context, portrait, ...size), calls]
}

export default function* portraitCases() {
  for (const unit of units) {
    const label = JSON.stringify(unit)
    yield [`known ${label}`, (module) => module.hasHDCreaturePortrait(unit)]
    yield [`no picture ${label}`, (module) => module.hdCreaturePortrait(unit)]
  }
  for (const [complete, width] of pictureStates)
    for (const unit of units)
      yield [
        `picture ${complete} ${width} ${JSON.stringify(unit)}`,
        (module) =>
          withPictures({ complete, width }, () =>
            module.hdCreaturePortrait(unit),
          ),
      ]
  const { next } = createRandom(8)
  const sizes = [96, 58, 768, 0, 33.3]
  for (const { width, height } of combinations({ width: sizes, height: sizes }))
    for (let round = 0; round < 40; round++) {
      const [left, top] = [next(900), next(900)]
      const crop = { x: left, y: top, w: 1 + next(768), h: 1 + next(768) }
      yield [
        `paint ${width} ${height} ${round}`,
        (module) => paint(module, { image: 'sheet', ...crop }, [width, height]),
      ]
    }
}

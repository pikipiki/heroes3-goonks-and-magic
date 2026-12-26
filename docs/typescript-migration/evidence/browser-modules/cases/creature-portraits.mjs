import castle from '../../../../../web/castle-hd-portraits-data.mjs'
import { combinations, createRandom, oddValues } from '../inputs.mjs'

const detailed = Object.keys(castle)
const names = ['Archer', '<b>"A"&\'', '', undefined, null, 7]
const units = combinations({
  id: [0, 7, '12', undefined, null, 'x'],
  key: [undefined, null, '', 'core:Angel!', 'a b<c>:d.e_f-g', 5],
  name: names,
})

function createCanvas(journal, name, size, height) {
  const dimensions = { width: 96, height }
  return {
    name,
    size,
    dataset: {},
    get width() {
      return dimensions.width
    },
    set width(value) {
      journal.push([name, 'width', value])
      dimensions.width = value
    },
    get height() {
      return dimensions.height
    },
    set height(value) {
      journal.push([name, 'height', value])
      dimensions.height = value
    },
    getBoundingClientRect() {
      journal.push([name, 'measured'])
      return { ...this.size }
    },
    getContext: (kind) => ({
      clearRect: (...area) => journal.push([name, kind, 'clear', ...area]),
      drawImage: ({ name: source }, ...area) =>
        journal.push([name, source, ...area]),
    }),
  }
}

function createObserver(journal, kind, created) {
  return class {
    constructor(callback) {
      created[kind] = callback
      journal.push([kind, 'created'])
    }
    observe(target, options) {
      journal.push([kind, 'observe', target.name, options])
    }
    unobserve(target) {
      journal.push([kind, 'unobserve', target.name])
    }
  }
}

class ReadyImage {
  name = 'sheet'
  complete = true
  naturalWidth = 512
  decode() {
    return new Promise(() => {})
  }
}

const atlasIds = new Map([
  [1, 0],
  [2, 9],
  [3, 23],
])

function paintSeries(module, seed, observed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const created = {}
  const sizes = [0, 40, 96.4, 300, 900].map((width) => ({ width, height: 50 }))
  const canvases = ['a', 'b', 'c', 'd', 'e'].map((name) =>
    createCanvas(journal, name, pick(sizes), pick([96, 96, 50])),
  )
  const assign = (canvas) => {
    canvas.dataset = {
      creaturePortrait: String(next(5)),
      creatureKey: pick(['core:unknown', undefined, pick(detailed)]),
    }
  }
  canvases.forEach(assign)
  let shown = canvases.slice(0, 1 + next(4))
  const root = {
    name: 'root',
    querySelectorAll: (selector) => {
      journal.push(selector)
      return shown
    },
  }
  const win = { goonkPortraitIds: next(5) ? atlasIds : undefined }
  Object.assign(globalThis, {
    window: win,
    Image: ReadyImage,
    devicePixelRatio: pick([1, 2, 3, 0]),
  })
  if (observed.includes('changes'))
    globalThis.MutationObserver = createObserver(journal, 'changes', created)
  if (observed.includes('sizes'))
    globalThis.ResizeObserver = createObserver(journal, 'sizes', created)
  const actions = [
    () => (win.goonkPortraitAtlas = pick([undefined, { name: 'atlas' }])),
    () => (win.goonkPortraitVersion = next(3)),
    () => {
      assign(pick(canvases))
      created.changes?.()
    },
    () => {
      shown = canvases.filter(() => next(3))
      created.changes?.()
    },
    () => {
      const target = pick(canvases)
      target.size = pick(sizes)
      created.sizes?.([{ target }])
    },
  ]
  for (let step = 0; step < 14; step++) {
    pick(actions)()
    journal.push(['paint', module.paintCreaturePortraits(root)])
  }
  journal.push(
    canvases.map((canvas) => [
      canvas._portraitSource?.name,
      canvas._portraitIndex,
      canvas._portraitVersion,
    ]),
  )
  return journal
}

function withPage(action) {
  const names = [
    'window',
    'Image',
    'devicePixelRatio',
    'MutationObserver',
    'ResizeObserver',
  ]
  const saved = names.map((name) => [name, globalThis[name]])
  try {
    return action()
  } finally {
    for (const [name, value] of saved)
      if (value === undefined) delete globalThis[name]
      else globalThis[name] = value
  }
}

export default function* creaturePortraitCases() {
  for (const unit of units)
    yield [
      `markup ${JSON.stringify(unit)}`,
      (module) => module.creaturePortrait(unit),
    ]
  for (const name of oddValues)
    yield [
      `markup ${String(name)}`,
      (module) => module.creaturePortrait({ id: name, key: name, name }),
    ]
  for (let seed = 1; seed <= 1500; seed++)
    yield [
      `paint without observers ${seed}`,
      (module) => withPage(() => paintSeries(module, seed, 'none')),
    ]
  for (const observed of ['changes only', 'changes and sizes', 'sizes only'])
    yield [
      `paint with ${observed}`,
      (module) =>
        Array.from({ length: 1500 }, (_, seed) =>
          withPage(() => paintSeries(module, seed, observed)),
        ),
    ]
}

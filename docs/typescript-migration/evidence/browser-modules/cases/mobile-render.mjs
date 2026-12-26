import { combinations, createRandom, oddValues } from '../inputs.mjs'

const agents = [undefined, '', 'Android 14', 'x ANDROID', 'iPhone']
const pages = combinations({
  search: ['', '?mobile=1', '?mobile=0', '?mobile=', '?mobile=2&mobile=1'],
  userAgent: agents,
  hinted: [undefined, true, false],
  matches: [true, false],
  known: [undefined, null, true, false],
})

function createPage(page) {
  const { search, userAgent, hinted, matches, known } = page
  const queries = []
  const win = {
    location: { search },
    navigator: { userAgent, userAgentData: { mobile: hinted } },
    matchMedia: (query) => {
      queries.push(query)
      return { matches }
    },
    goonkMobileActive: known,
  }
  return { win, queries }
}

function useWindow(value, action) {
  const previous = globalThis.window
  globalThis.window = value
  try {
    return action()
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
}

const kinds = [
  'webgl',
  'webgl2',
  'experimental-webgl',
  '2d',
  'webgl23',
  'WEBGL',
]

function configure(module, { mobile, events, engine, page }) {
  const calls = []
  const listeners = {}
  const canvas = {
    getContext(...request) {
      calls.push([this === canvas, ...request])
      return `context ${calls.length}`
    },
  }
  if (events)
    canvas.addEventListener = (name, listener, capture) => {
      calls.push([name, capture])
      listeners[name] = listener
    }
  const { win } = createPage(page)
  if (engine !== undefined) win.Module = engine && { ...engine(calls) }
  return useWindow(win, () => {
    const results = [module.configureMobileSource(canvas, mobile)]
    results.push(module.configureMobileSource(canvas, mobile))
    for (const kind of kinds)
      for (const options of [undefined, { alpha: false }])
        results.push(canvas.getContext(kind, options))
    listeners.webglcontextlost?.({
      preventDefault: () => calls.push('prevented'),
    })
    listeners.webglcontextrestored?.({})
    return [results, calls, Object.keys(canvas), win.goonkMobileActive]
  })
}

const engines = [
  undefined,
  null,
  () => ({}),
  (calls) => ({ _vcmiOnCanvasResize: () => calls.push('resized') }),
  () => ({
    _vcmiOnCanvasResize: () => {
      throw new Error('lost')
    },
  }),
]

function resizeSeries(module, seed) {
  const { next, pick } = createRandom(seed)
  let now = 0
  const options = pick([
    {},
    { settleMs: 50 },
    { maxPixels: 90000 },
    { settleMs: 0, maxPixels: 1 },
  ])
  const sizer = module.createCanvasSizer({ clock: () => now, ...options })
  const canvases = [
    { width: 0, height: 0 },
    { width: 300, height: 150 },
  ]
  return Array.from({ length: 40 }, () => {
    now += pick([0, 1, 49, 50, 119, 120, 121])
    const canvas = pick(canvases)
    if (!next(12)) sizer.release(canvas)
    if (!next(9)) canvas[pick(['width', 'height'])] = 0
    const released = { ...canvas }
    const width = pick([320, 321, 844, 2000, 0.2])
    const height = pick([568, 390, 2000, 0.2])
    const ratio = pick([[], [1], [1.5], [2], [3], [undefined]])
    return [released, sizer.fit(canvas, width, height, ...ratio), { ...canvas }]
  })
}

export default function* mobileRenderCases() {
  yield [
    'default pixel limit',
    (module) =>
      Array.from({ length: 4000 }, (_, step) => {
        const canvas = { width: 1, height: 1 }
        const sizer = module.createCanvasSizer({ clock: () => 0 })
        return [sizer.fit(canvas, 1200 + step, 1100 + step, 3), canvas]
      }),
  ]
  const known = []
  for (const page of pages) {
    known.push(page)
    yield [
      `layout ${JSON.stringify(page)}`,
      (module) => {
        const { win, queries } = createPage(page)
        const first = module.isMobileLayout(win)
        return [
          first,
          module.isMobileLayout(win),
          useWindow(win, () => module.isMobileLayout()),
          win.goonkMobileActive,
          queries,
        ]
      },
    ]
  }
  yield [
    'no navigator',
    (module) =>
      module.isMobileLayout({
        location: { search: '' },
        matchMedia: () => ({ matches: false }),
      }),
  ]
  for (const mobile of [undefined, true, false])
    for (const events of [true, false])
      for (const [index, engine] of engines.entries())
        for (const page of known.filter((_, place) => place % 23 === 0))
          yield [
            `source ${mobile} ${events} ${index} ${JSON.stringify(page)}`,
            (module) => configure(module, { mobile, events, engine, page }),
          ]
  for (const canvas of [null, undefined])
    for (const mobile of [true, false, undefined])
      yield [
        `no canvas ${canvas} ${mobile}`,
        (module) => module.configureMobileSource(canvas, mobile),
      ]
  for (let seed = 1; seed <= 400; seed++)
    yield [`sizes ${seed}`, (module) => resizeSeries(module, seed)]
  for (const ratio of oddValues)
    yield [
      `ratio ${String(ratio)}`,
      (module) =>
        module.createCanvasSizer().fit({ width: 1, height: 1 }, 9, 7, ratio),
    ]
}

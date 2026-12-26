import { createRandom } from '../inputs.mjs'

const actions = [
  'compare',
  'compare',
  'store',
  'nudge',
  'resize',
  'silent',
  'scroll',
  'zoom',
  'turn',
  'point',
]

function createPage(kind, listeners) {
  const signal = (name) => ({
    addEventListener(type, listener) {
      listeners.push([name, type, listener])
    },
  })
  if (kind === 'detached') return { ownerDocument: { defaultView: null } }
  if (kind === 'missing') return {}
  const view = { ...signal('window'), innerWidth: 360, innerHeight: 740 }
  if (kind === 'full')
    view.visualViewport = {
      ...signal('viewport'),
      width: 360,
      height: 740,
      offsetLeft: 0,
      offsetTop: 0,
      scale: 1,
    }
  return { ownerDocument: { defaultView: view } }
}

function playTouch(module, kind, steps, sized) {
  const listeners = []
  const page = createPage(kind, listeners)
  const bounds = { left: 20, top: 60, right: 220, bottom: 160 }
  if (sized) Object.assign(bounds, { width: 200, height: 100 })
  const element = {
    ...page,
    clientWidth: 400,
    clientHeight: 150,
    getBoundingClientRect: () => ({ ...bounds }),
  }
  const view = page.ownerDocument?.defaultView
  const fire = (name, type) => {
    for (const [owner, known, listener] of listeners)
      if (owner === name && known === type) listener()
  }
  let before = null
  const change = (target, amount, names) => {
    const name = names[Math.abs(Math.trunc(amount * 7)) % names.length]
    if (target) target[name] += amount
  }
  const viewportFields = ['width', 'height', 'offsetLeft', 'offsetTop', 'scale']
  const play = {
    compare: () => module.sameTouchGeometry(element, before),
    store: () => (before = module.touchGeometry(element)),
    nudge: (amount) => change(bounds, amount, Object.keys(bounds)),
    silent: (amount) => change(view, amount, ['innerWidth', 'innerHeight']),
    resize(amount) {
      change(view, amount, ['innerWidth', 'innerHeight'])
      fire('window', 'resize')
    },
    scroll(amount) {
      change(view?.visualViewport, amount, viewportFields)
      fire('viewport', 'scroll')
    },
    zoom(amount) {
      change(view?.visualViewport, amount, viewportFields)
      fire('viewport', 'resize')
    },
    turn: () => fire('window', 'orientationchange'),
    point: (amount) =>
      module.localPointer(element, { clientX: 50 + amount, clientY: 90 }),
  }
  const log = steps.map(([name, amount]) => [name, play[name](amount)])
  return [log, listeners.map(([name, type]) => `${name} ${type}`)]
}

function* clicks() {
  for (const detail of [0, 1, 2, -1, undefined])
    for (const pointerType of [undefined, '', 'mouse', 'touch'])
      for (const sourceCapabilities of [
        undefined,
        null,
        {},
        { firesTouchEvents: false },
        { firesTouchEvents: true },
      ])
        yield [
          `click ${detail} ${pointerType}`,
          (module) =>
            module.isPointerClick({ detail, pointerType, sourceCapabilities }),
        ]
}

export default function* touchGeometryCases() {
  const random = createRandom(53)
  yield* clicks()
  for (const width of [0, 50])
    for (const height of [0, 80])
      yield [
        `collapsed ${width} ${height}`,
        (module) =>
          module.localPointer(
            {
              clientWidth: 100,
              clientHeight: 40,
              getBoundingClientRect: () => ({ left: 5, top: 9, width, height }),
            },
            { clientX: 30, clientY: 31 },
          ),
      ]
  for (let index = 0; index < 20000; index++) {
    const kind = random.pick([
      'full',
      'full',
      'full',
      'old',
      'detached',
      'missing',
    ])
    const amounts = [0, 0, 0.5, -0.5, 1, -1, 2, 0.3]
    const steps = Array.from({ length: 16 }, () => [
      random.pick(actions),
      random.pick(amounts),
    ])
    const sized = random.next(3) > 0
    yield [`touch ${index}`, (module) => playTouch(module, kind, steps, sized)]
  }
}

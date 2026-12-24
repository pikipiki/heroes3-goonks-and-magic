import { createRandom } from '../inputs.mjs'

const actions = ['width', 'height', 'notify', 'resize', 'turn', 'zoom', 'grow']

function playSize(module, steps, options) {
  const log = []
  let notify = () => {}
  let size = 300
  const root = {
    get clientWidth() {
      log.push('read width')
      return size
    },
    get clientHeight() {
      log.push('read height')
      return size * 2
    },
  }
  class Observer {
    constructor(callback) {
      notify = callback
    }
    observe(target) {
      log.push(['observe', target === root])
    }
  }
  const events = options.events ? new EventTarget() : {}
  const viewport = new EventTarget()
  if (options.viewport !== undefined)
    events.visualViewport = options.viewport ? viewport : null
  globalThis.ResizeObserver = options.global ? Observer : undefined
  const measured = module.createRootSize(
    root,
    ...(options.global
      ? [undefined]
      : [options.observer ? Observer : undefined]),
    ...(options.bare ? [] : [events]),
  )
  const play = {
    width: () => log.push(measured.width),
    height: () => log.push(measured.height),
    notify: () => notify(),
    resize: () => events.dispatchEvent?.(new Event('resize')),
    turn: () => events.dispatchEvent?.(new Event('orientationchange')),
    zoom: () => viewport.dispatchEvent(new Event('resize')),
    grow: () => {
      size += 7
    },
  }
  for (const step of steps) play[step]()
  return [log, Object.keys(measured)]
}

export default function* rootSizeCases() {
  const random = createRandom(51)
  for (let index = 0; index < 10000; index++) {
    const steps = Array.from({ length: 14 }, () => random.pick(actions))
    const options = {
      global: random.next(4) === 0,
      observer: random.next(4) > 0,
      bare: random.next(6) === 0,
      events: random.next(5) > 0,
      viewport: random.pick([undefined, null, false, true, true]),
    }
    yield [
      `size ${index}`,
      (module) => {
        const { ResizeObserver } = globalThis
        try {
          return playSize(module, steps, options)
        } finally {
          globalThis.ResizeObserver = ResizeObserver
        }
      },
    ]
  }
}

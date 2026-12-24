import { describe, onStage, releaseScreen } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { freshCopy } from '../page-fixture.mjs'
import { createClock, settle, stubGlobals } from '../virtual-clock.mjs'

const windows = [
  null,
  undefined,
  {},
  { mode: 'menu' },
  { mode: 'menu', rect: { w: 0, h: 5 } },
  { mode: 'menu', rect: { w: 5, h: 0 } },
  { rect: { w: 5, h: 5 } },
  { mode: 'menu', rect: { w: 5, h: 5 } },
  { mode: 'lobby', rect: { w: 5, h: 5 } },
  { mode: 'map', rect: { w: 5, h: 5 } },
]
const delays = [1, 499, 500, 1700, 5999, 6000, 90000, 180000]

function intervals(clock) {
  const stopped = new Set()
  let last = 0
  const repeat = (key, action, period) =>
    clock.plan(period, () => {
      if (stopped.has(key)) return
      action()
      repeat(key, action, period)
    })
  return {
    setInterval(action, period) {
      const key = ++last
      repeat(key, action, period)
      return key
    },
    clearInterval: (key) => stopped.add(key),
  }
}

const announce = (detail) =>
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))

const bootSteps = (boot, status, { next, pick }) => [
  () => boot.start(),
  () => boot.plan(pick([0, -1, 5000000, 2048])),
  () => boot.progress(pick([1, 1024, 900000])),
  () => boot.progress(pick([1, 1024, 900000])),
  () => boot.launching(),
  () => next(3) || boot.ready(),
  () => next(4) || boot.fail(new Error('network')),
  () => status.querySelector('button')?.click(),
  () => announce(pick(windows)),
  () => document.body.toggleAttribute('data-goonk-boot', next(4) > 0),
  () => {
    window.goonkEngineProgress = pick([
      undefined,
      { loaded: 1024, total: 90000 },
    ])
  },
]

async function playBoot(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock()
  const journal = []
  const note = (...event) => journal.push([clock.now, ...event])
  const restore = clock.install({
    ...intervals(clock),
    requestAnimationFrame: (action) => clock.plan(16, action),
    location: { reload: () => note('reload') },
  })
  const nativeError = console.error
  console.error = (label, error) => note(label, error.message)
  window.goonkEngineProgress = undefined
  window.goonkEngineStartupError = next(9) ? undefined : new Error('startup')
  document.body.toggleAttribute('data-goonk-boot', next(9) > 0)
  try {
    return await onStage('<section></section>', async (stage) => {
      const status = stage.querySelector('section')
      const boot = module.createTemporaryBoot(status)
      const steps = bootSteps(boot, status, random)
      note(describe(document.body))
      for (let turn = 0; turn < 24; turn++) {
        if (next(4))
          Promise.resolve(pick(steps)()).then(() => note('finished', turn))
        else await clock.runUntil(clock.now + pick(delays))
        await settle()
        note(describe(document.body))
      }
      await clock.runUntil(clock.now + 200000)
      note(describe(document.body))
      return journal
    })
  } finally {
    console.error = nativeError
    window.goonkEngineProgress = undefined
    window.goonkEngineStartupError = undefined
    document.body.removeAttribute('data-goonk-boot')
    restore()
    await releaseScreen(address)
  }
}

function playHandoff(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const frames = []
  const handoff = module.createBootHandoff({
    finish: () => journal.push('finish'),
    schedule: (action) => frames.push(action),
  })
  for (let turn = 0; turn < 12; turn++) {
    if (next(2)) handoff.receive(pick(windows))
    else frames.shift()?.()
    journal.push([frames.length, handoff.done])
  }
  return journal
}

function openGame(address, { spinner, boot, mode }) {
  return onStage(spinner ? '<i id="spinner"></i>' : '', async () => {
    const frames = []
    const journal = []
    const restore = stubGlobals({
      requestAnimationFrame: (action) => frames.push(action),
    })
    window.goonkTemporaryBoot = boot && { ready: () => journal.push('ready') }
    if (mode) document.body.setAttribute('data-goonk-boot', '')
    try {
      await freshCopy(address)
      for (const state of [null, ...windows, windows[7]]) {
        announce(state)
        journal.push(frames.length)
        while (frames.length) frames.shift()()
        journal.push(document.body.outerHTML)
      }
      return journal
    } finally {
      restore()
      window.goonkTemporaryBoot = undefined
      document.body.removeAttribute('data-goonk-boot')
    }
  })
}

export default function* bootCases() {
  for (const bytes of [0, 1, 405 * 1024 * 1024, 1e12, NaN])
    for (const expected of [undefined, 1, 0, 5000])
      yield [
        `progress ${bytes} ${expected}`,
        (module) => module.temporaryProgress(bytes, expected),
      ]
  for (const spinner of [true, false])
    for (const boot of [true, undefined])
      for (const mode of [true, false])
        yield [
          `opening ${spinner} ${boot} ${mode}`,
          (_module, address) => openGame(address, { spinner, boot, mode }),
        ]
  for (let seed = 1; seed <= 200; seed++)
    yield [`handoff ${seed}`, (module) => playHandoff(module, seed)]
  for (let seed = 1; seed <= 300; seed++)
    yield [
      `series ${seed}`,
      (module, address) => playBoot(module, seed, address),
    ]
}

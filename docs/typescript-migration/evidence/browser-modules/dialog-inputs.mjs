import { describe, onStage, releaseScreen, send, speak } from './dom-inputs.mjs'
import { createRandom } from './inputs.mjs'
import { createClock, settle } from './virtual-clock.mjs'

const amounts = ['', '0', '1', '2', '3', '7', '99', '1.5', '-4', '100000']
const delays = [1, 350, 1999, 2500, 3999, 4000, 4999, 5000, 6001]

export async function finishRendering() {
  for (let round = 0; round < 6; round++) await settle()
}

const controls = (selector) => [...document.body.querySelectorAll(selector)]

function pressButton({ pick }) {
  const button = pick(controls('button'))
  button?.click()
}

function pressOffered({ pick }) {
  const button = pick(controls('button:not(:disabled)'))
  button?.click()
}

function pressInside({ pick }) {
  pick(controls('h2,h3,p,strong,article,header,span'))?.click()
}

function changeSelect({ next, pick }) {
  const field = pick(controls('select'))
  if (!field?.options.length) return
  if (next(3)) field.focus()
  field.selectedIndex = next(field.options.length)
  send(field, 'input')
  send(field, 'change')
}

function changeField({ next, pick }) {
  const field = pick(controls('input'))
  if (!field) return
  if (field.type === 'checkbox') {
    field.click()
    return
  }
  if (next(2)) field.focus()
  field.value = pick(amounts)
  send(field, 'input')
  if (next(2)) send(field, 'change')
}

export async function playDialog(module, seed, address, scenario) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock({ rounds: 6 })
  const journal = []
  const restore = clock.install({
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: (action) => clock.plan(16, action),
    ...scenario.globals?.(random, journal),
  })
  const note = (...event) => journal.push([clock.now, ...event])
  speak(random)
  try {
    return await onStage(scenario.markup, async (stage) => {
      let answer = null
      const command = (...order) => {
        note('command', ...order)
        if (answer) answer(order)
      }
      const dialog = scenario.create(module, { stage, command, note, random })
      const attempt = (label, action) => {
        try {
          const result = action()
          if (result !== undefined) note(label, result)
        } catch (error) {
          note(label, error.name)
        }
      }
      if (scenario.answer)
        answer = (order) => {
          if (!next(3)) scenario.answer(dialog, random, order)
        }
      const shared = [
        () => pressButton(random),
        () => pressOffered(random),
        () => pressOffered(random),
        () => pressOffered(random),
        () => pressInside(random),
        () => changeSelect(random),
        () => changeField(random),
        () => controls('[data-opener]')[0]?.focus(),
        () => {
          speak(random)
          window.dispatchEvent(new Event('goonk-language'))
        },
      ]
      const steps = [...shared, ...scenario.steps(dialog, random)]
      for (const step of scenario.start(dialog, random)) {
        attempt('start', step)
        await finishRendering()
      }
      note(describe(document.body))
      for (let turn = 0; turn < 24; turn++) {
        if (next(6)) attempt('step', pick(steps))
        else await clock.runUntil(clock.now + pick(delays))
        await finishRendering()
        note(describe(document.body))
      }
      await clock.runUntil(clock.now + 9000)
      note(describe(document.body))
      scenario.finish?.(dialog)
      await clock.runUntil(clock.now + 9000)
      note(describe(document.body))
      return journal
    })
  } finally {
    restore()
    await releaseScreen(address)
  }
}

export function dialogCases(count, scenario) {
  function* cases() {
    for (let seed = 1; seed <= count; seed++)
      yield [
        `series ${seed}`,
        (module, address) => playDialog(module, seed, address, scenario),
      ]
  }
  return Object.assign(cases, { apart: true })
}

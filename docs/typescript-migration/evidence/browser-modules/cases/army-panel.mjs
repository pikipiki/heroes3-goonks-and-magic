import { describe, releaseScreen, send, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { playScreen, takeSteps } from '../screen-play.mjs'
import { createFrames, withoutFocusRing } from '../steady-screen.mjs'

const names = ['Pikemen', 'Imp & <b>', 'Pikemen', 'Monks']

function createUnit({ next, pick }) {
  if (!next(3)) return pick([null, undefined])
  const kind = next(names.length)
  return {
    ...(next(8) ? { id: 10 + kind } : {}),
    name: names[kind],
    count: pick([1, 1, 2, 3, 12, 40]),
  }
}

const createArmy = (random, armyId) => ({
  id: armyId,
  name: random.pick([`Army ${armyId}`, 'Hero "Orrin" <i>']),
  needsLastStack: random.pick([undefined, true]),
  slots: random.next(9)
    ? Array.from({ length: random.pick([7, 7, 7, 3]) }, () =>
        createUnit(random),
      )
    : random.pick([undefined, null, []]),
})

const createArmies = (random) =>
  random
    .pick([[1, 2], [1, 2], [1, 2], [1], []])
    .map((armyId) => createArmy(random, armyId))

function createOptions(random, note) {
  const { next, pick } = random
  const handlers = {
    onTransferAll: note('transfer'),
    onInfo: note('info'),
    onManage: note('manage'),
    onUpgradeAll: note('upgrade'),
    onMessage: note('message'),
  }
  const options = { onMove: note('move') }
  for (const [name, handler] of Object.entries(handlers))
    if (next(4)) options[name] = handler
  if (next(6))
    options.portrait = (unit) =>
      `<img alt="${unit.name.length}" src="${unit.id}.png">`
  if (next(4)) options.showVisitorPlaceholder = next(3) > 0
  if (next(3)) options.readOnly = !next(4)
  return options
}

function playerSteps(random, stage, journal) {
  const { next, pick } = random
  const anyOf = (selector) => {
    const found = [...stage.querySelectorAll(selector)]
    return found.length ? pick(found) : null
  }
  const press = (selector) => {
    const button = anyOf(selector)
    if (!button) return
    if (next(2)) button.focus()
    button.click()
  }
  const focusElsewhere = () =>
    anyOf('input:not(:disabled),button:not(:disabled)')?.focus()
  return [
    ...Array(6).fill(() => press('.army-troop')),
    () => {
      focusElsewhere()
      anyOf('.army-troop')?.click()
    },
    () => {
      focusElsewhere()
      anyOf('button')?.click()
    },
    () => press('.army-transfer-all'),
    () => press('.army-upgrade-all'),
    () => press('.ui-overflow-trigger'),
    () => press('[role=menuitem]'),
    () => press('#army-split'),
    () => press('#army-split'),
    () => {
      const amount = stage.querySelector('input[type=number]')
      if (!amount) return
      amount.focus()
      amount.value = pick([
        ...['1', '2', '5', '0', '-1', '2.5', '99', ''],
        ...[amount.max, String(Number(amount.max) + 1)],
      ])
      send(amount, 'input')
    },
    () => {
      const amount = stage.querySelector('input[type=number]')
      if (!amount) return
      const key = pick(['Enter', 'Enter', '4'])
      const options = { key, bubbles: true, cancelable: true }
      journal.push([
        'key',
        amount.dispatchEvent(new KeyboardEvent('keydown', options)),
      ])
    },
    () => {
      const control = anyOf('button,input')
      if (control) control.disabled = false
    },
    () => {
      const split = stage.querySelector('#army-split')
      if (split) send(split, 'change')
    },
  ]
}

function play(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const frames = createFrames()
  speak(random)
  return playScreen(
    '<button>Outside</button><div></div>',
    async (screen) => {
      const { stage, journal } = screen
      const body = stage.querySelector('div')
      const note =
        (name) =>
        (...request) =>
          journal.push([name, ...request])
      let armies = createArmies(random)
      let options = createOptions(random, note)
      let panel
      const render = () => {
        panel = module.renderArmyPanel({
          body,
          ...(armies.length || next(2) ? { armies } : {}),
          ...options,
        })
      }
      const refresh = (following, target) => {
        const accepted = panel.refreshArmies(following, target)
        journal.push(['refresh', accepted])
        if (accepted) armies = following ?? []
      }
      const changeOneSlot = () => {
        const following = structuredClone(armies)
        const slots = pick(following)?.slots
        if (slots) slots[next(7)] = createUnit(random)
        return following
      }
      const steps = [
        () => refresh(structuredClone(armies), null),
        () => refresh(structuredClone(armies), null),
        () => refresh(changeOneSlot(), { army: '1', slot: '2' }),
        () => refresh(changeOneSlot()),
        () => refresh(armies.map((army) => createArmy(random, army.id))),
        () => refresh(pick([undefined, createArmies(random), armies.slice(1)])),
        () => refresh([...armies].reverse()),
        () => {
          const parts =
            '.army-slot-art,.army-slot-name,.army-slot-count,.army-transfer-all'
          if (!next(3)) pick([...stage.querySelectorAll(parts)])?.remove()
        },
        () => {
          speak(random)
          if (next(3)) return
          armies = createArmies(random)
          options = createOptions(random, note)
          render()
        },
      ]
      render()
      journal.push(describe(stage))
      await takeSteps(
        24,
        random,
        [
          ...steps,
          ...playerSteps(random, stage, journal),
          ...playerSteps(random, stage, journal),
        ].map((step) => async () => {
          step()
          journal.push(describe(stage))
          await frames.pass()
        }),
      )
      await releaseScreen(address)
    },
    frames.values,
  )
}

export default () =>
  series(200, (...values) => withoutFocusRing(() => play(...values)))

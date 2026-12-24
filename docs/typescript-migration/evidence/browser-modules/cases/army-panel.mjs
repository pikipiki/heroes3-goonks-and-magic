import '../style-iterator.mjs'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { settle } from '../virtual-clock.mjs'

const generatedId = /ui-menu-\d+|_r_[a-z0-9]+_/g
const drawn = (stage) => {
  const [markup, controls] = describe(stage)
  return [markup.replaceAll(generatedId, 'generated'), controls]
}
const names = ['Pikemen', 'Archers', '<b>"&\'</b>']

function createArmies(random) {
  const { next, pick } = random
  const unit = () => {
    const kind = next(3)
    return {
      id: pick([kind, kind, kind, kind, undefined, null]),
      name: names[kind],
      count: pick([1, 2, 3, 12, 40]),
    }
  }
  const slots = () =>
    pick([
      undefined,
      [],
      ...Array(8).fill(
        Array.from({ length: next(8) }, () => (next(3) ? unit() : null)),
      ),
      Array.from({ length: 7 }, unit),
    ])
  const all = [1, 2, 3].map((armyId) => ({
    id: armyId,
    name: pick(['Garrison', 'Hero "Orrin"', '<i>']),
    slots: slots(),
    needsLastStack: pick([undefined, true, false]),
  }))
  return all.slice(0, pick([0, 1, 1, 2, 2, 2, 2, 2, 2, 3]))
}

function createOptions(random, journal) {
  const { next, pick } = random
  const options = {
    portrait: (unit) => `<img alt="" src="${unit.id}.png">`,
    showVisitorPlaceholder: pick([true, true, false, undefined]),
    readOnly: pick([false, false, false, undefined, true]),
  }
  for (const name of [
    'onMove',
    'onTransferAll',
    'onInfo',
    'onManage',
    'onUpgradeAll',
    'onMessage',
  ])
    if (next(7)) options[name] = (...values) => journal.push([name, ...values])
  if (!next(6)) delete options.portrait
  return options
}

function createSteps(random, stage, view, page) {
  const { next, pick } = random
  const controls = (selector) => [...stage.querySelectorAll(selector)]
  const press = (selector) => pick([...controls(selector), null])?.click()
  const vary = () =>
    page.armies.map((army) => ({
      ...army,
      slots: army.slots?.map((unit) =>
        unit && !next(4) ? { ...unit, count: unit.count + 1 } : unit,
      ),
    }))
  const refresh = (armies) => {
    page.armies = armies
    return view.refreshArmies(armies)
  }
  return [
    ...Array(6).fill(() => press('.army-troop')),
    ...Array(3).fill(() => press('.army-troop:not([data-empty])')),
    ...Array(2).fill(() => press('.army-troop[data-empty]')),
    ...Array(3).fill(() => stage.querySelector('#army-split')?.click()),
    ...Array(2).fill(() => {
      const amount = stage.querySelector('input[type=number]')
      if (amount) amount.value = pick(['', '0', '1', '2', '3', '2.5', '39'])
    }),
    () => press('.army-transfer-all'),
    () => press('.army-upgrade-all'),
    () => press('.ui-overflow-trigger'),
    () => press('.army-transfer-tools button'),
    () => press('[role=menu] button'),
    () => press('[role=menu] button'),
    () => refresh(vary()),
    () => refresh(vary()),
    () => refresh(page.armies),
    () => refresh(createArmies(random)),
    () => view.refreshArmies(),
    () => view.refreshArmies([...page.armies].reverse()),
    () => {
      const amount = stage.querySelector('input[type=number]')
      if (!amount) return
      amount.focus()
      const event = new KeyboardEvent('keydown', {
        key: pick(['Enter', '4']),
        cancelable: true,
        bubbles: true,
      })
      return amount.dispatchEvent(event)
    },
    () => {
      for (const control of controls('button,input')) control.disabled = false
    },
    () => send(stage, 'change'),
    () => speak(random),
    () =>
      pick(
        controls('.army-slot-count,.army-slot-name,.army-slot-art'),
      )?.remove(),
  ]
}

async function play(module, seed, address) {
  const random = createRandom(seed * 7919)
  speak(random)
  try {
    return onStage('<p>Old sheet</p>', (stage) => {
      const journal = []
      const page = { armies: createArmies(random) }
      const view = module.renderArmyPanel({
        body: stage,
        armies: random.next(30) ? page.armies : undefined,
        ...createOptions(random, journal),
      })
      journal.push(drawn(stage))
      const steps = createSteps(random, stage, view, page)
      for (let step = 0; step < 24; step++) {
        try {
          journal.push(random.pick(steps)())
        } catch (error) {
          journal.push(error.name)
        }
        journal.push(drawn(stage))
      }
      return journal
    })
  } finally {
    await releaseScreen(address)
    await settle()
  }
}

const splitAmounts = ['', '0', '1', '2', '2.5', '11', '12', '13']

function splitTroop(stage, amount, target) {
  const slots = () => [...stage.querySelectorAll('.army-troop')]
  slots()[0].click()
  stage.querySelector('#army-split').click()
  stage.querySelector('input[type=number]').value = amount
  slots()[target].click()
}

async function playSplits(module, seed, address) {
  const random = createRandom(seed * 7919)
  speak(random)
  const unit = { id: 1, name: 'Pikemen', count: 12 }
  const armies = [{ id: 1, name: 'Orrin', slots: [unit, { ...unit }, null] }]
  try {
    return splitAmounts.flatMap((amount) =>
      [0, 1, 2].map((target) =>
        onStage('', (stage) => {
          const journal = []
          module.renderArmyPanel({
            body: stage,
            armies,
            portrait: () => '',
            onMove: (move) => journal.push(['onMove', move]),
            onMessage: (message) => journal.push(['onMessage', message]),
          })
          splitTroop(stage, amount, target)
          return [...journal, drawn(stage)]
        }),
      ),
    )
  } finally {
    await releaseScreen(address)
    await settle()
  }
}

export default () => [
  ...series(150, play),
  ...series(6, playSplits).map(([label, action]) => [`split ${label}`, action]),
]

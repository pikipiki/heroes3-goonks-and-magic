import { describe, releaseScreen, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'

const gold = (amount) => [0, 0, 0, 0, 0, 0, amount]
const unitFields = {
  name: ['Pikeman', '<Archer>', undefined],
  count: [1, 4, 1200],
  available: [true, true, true, false],
  limited: [true, false],
  targetName: ['Halberdier', '<Elite>'],
  rect: [
    { x: 10, y: 20, w: 58, h: 64 },
    { x: 10, y: 20, w: 0, h: 64 },
    { x: 10, y: 20, w: 58, h: 0 },
  ],
}
const drawQuote = (random) => ({
  title: random.pick(['Hill Fort', 'Fort <2>', undefined]),
  hash: random.pick([41, 41, 42, 43]),
  armyId: random.pick([5, 5, 6]),
  units: Array.from({ length: random.next(5) }, (_unit, slot) => ({
    slot: slot * 2,
    cost: random.pick([
      [],
      gold(0),
      gold(100),
      gold(900),
      [2, 0, 0, 1],
      gold(-5),
    ]),
    ...sample(unitFields, random),
  })),
})
const operationFields = {
  hash: [41, 41, 42],
  armyId: [5, 5, 6],
  status: ['done', 'done', 'changed', 'running', 'failed'],
  completedSteps: [0, 1, 3, undefined],
}

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  return playScreen(
    '<div class="mobile-play"></div>',
    async ({ stage, journal }) => {
      const fort = module.createHillFort({
        root: stage,
        command: (...request) => journal.push(request),
      })
      let state
      const roster = () => stage.querySelector('.hill-fort__roster')
      const note = () =>
        journal.push(
          { ...stage.dataset },
          roster()?.scrollTop,
          document.activeElement.outerHTML.slice(0, 200),
          describe(stage),
        )
      const update = (following) => {
        state = following
        fort.update(state)
        note()
      }
      const open = () =>
        update({
          turn: pick([true, true, true, false]),
          resources: pick([gold(1000), gold(1000), [5, 5, 5, 5], undefined]),
          windowToken: 7,
          hillFort: drawQuote(random),
          hillFortOperation: pick([
            undefined,
            null,
            sample(operationFields, random),
          ]),
        })
      const press = () => {
        pressSomething(stage, random)
        note()
      }
      const paint = () =>
        journal.push(fort.paint({ name: 'game', width: 1600, height: 900 }))
      const upgrade = () => {
        stage.querySelector('[data-hill-fort-upgrade]')?.click()
        note()
      }
      const order = () => {
        const units = drawQuote(random).units.map((unit) => ({
          ...unit,
          available: true,
          cost: gold(5),
        }))
        const hillFort = { title: 'Fort', hash: 41, armyId: 5, units }
        const base = { turn: true, resources: gold(1000), windowToken: 7 }
        update({ ...base, hillFort })
        upgrade()
        stage.querySelector('[data-hill-fort-secondary]')?.click()
        note()
        upgrade()
        if (next(3)) upgrade()
        const operation = { hash: 41, armyId: 5, completedSteps: 2 }
        for (const status of ['running', pick(['done', 'running', 'failed'])])
          update({ ...state, hillFortOperation: { ...operation, status } })
        if (next(2)) update({})
        update({ ...base, hillFort })
        press()
      }
      paint()
      open()
      await takeSteps(20, random, [
        open,
        press,
        press,
        press,
        press,
        upgrade,
        upgrade,
        paint,
        order,
        order,
        order,
        () => roster() && (roster().scrollTop = 1 + next(90)),
        () => {
          stage.querySelector('input:enabled')?.focus()
          press()
        },
        () => update(structuredClone(state)),
        () =>
          update({
            ...state,
            hillFortOperation: { hash: 41, armyId: 5, status: 'done' },
          }),
        () =>
          update({
            ...state,
            hillFortOperation: sample(operationFields, random),
          }),
        () => next(4) || update({}),
      ])
      fort.update({})
      await releaseScreen(address)
    },
  )
}

export default function* hillFortCases() {
  yield* series(500, play)
}

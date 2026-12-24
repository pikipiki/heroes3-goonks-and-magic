import { describe, onStage, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const sheet =
  '<section class="mobile-sheet"><div></div><footer>Close</footer></section>'

function createFamilies({ next, pick }) {
  const variant = (_, index) => ({
    id: next(140),
    key: `core:${index}`,
    name: pick(['Pikeman', '<b>"&\'', null, undefined]),
    icon: 'icon',
    built: !!next(3),
    cost: next(9),
  })
  return Array.from({ length: next(4) }, (_, level) => ({
    level,
    count: next(3),
    variants: Array.from({ length: next(4) }, variant),
  }))
}

async function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock()
  const journal = []
  const restore = clock.install({})
  const note = (...event) => journal.push([clock.now, ...event])
  speak(random)
  try {
    return await onStage(sheet, async (stage) => {
      let state = {
        mode: 'fort',
        turn: true,
        fortFamilies: createFamilies(random),
      }
      const batch = module.createRecruitmentBatch({
        root: stage,
        body: stage.querySelector('div'),
        getState: () => state,
        openSheet: (name, title) => {
          note('sheet', name, title)
          stage.dataset.sheet = name
        },
        command: (...order) => note('command', ...order),
        portrait: (unit) => `<i>${JSON.stringify(unit)}</i>`,
      })
      const open = () => stage.dispatchEvent(new Event('goonk-recruit-all'))
      const recruit = () => {
        const fortFamilies = state.fortFamilies?.map((family) => ({
          ...family,
          count: Math.max(0, family.count - next(2)),
        }))
        state = { ...state, fortFamilies }
        batch.update(state)
      }
      const steps = [
        open,
        open,
        () => batch.confirm(),
        () => batch.confirm(),
        recruit,
        recruit,
        () => batch.update(state),
        async () => {
          state = { ...state, mode: 'town' }
          await clock.runUntil(clock.now + 2200)
          state = { ...state, mode: 'fort', turn: true }
          batch.update(state)
        },
        () => clock.runUntil(clock.now + pick([1, 349, 350, 1000, 2200])),
        () => clock.runUntil(clock.now + pick([1, 349, 350, 1000, 2200])),
        () => {
          const mode = pick([
            'fort',
            'fort',
            'fort',
            'town',
            'menu',
            'lobby',
            'load',
          ])
          state = { ...state, mode, turn: !!next(6) }
          batch.update(state)
        },
        () => {
          state = { ...state, mode: 'fort', turn: true }
        },
        () => {
          if (next(3)) return
          state = {
            ...state,
            fortFamilies: pick([undefined, createFamilies(random)]),
          }
        },
        () => {
          if (next(3)) return
          batch.close()
          stage.dataset.sheet = ''
        },
        () => speak(random),
      ]
      open()
      if (next(4)) batch.confirm()
      for (let step = 0; step < 16; step++) {
        await pick(steps)()
        note(describe(stage))
      }
      await clock.runUntil(clock.now + 9000)
      note(describe(stage))
      return journal
    })
  } finally {
    restore()
  }
}

export default () => series(400, play)

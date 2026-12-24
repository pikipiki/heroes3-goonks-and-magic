import { describe, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'

const areas = [
  { x: 10, y: 20, w: 100, h: 80 },
  { x: 300, y: 200, w: 41, h: 63 },
  { x: 5, y: 5, w: 0, h: 10 },
  { x: 5, y: 5, w: 10, h: 0 },
]
const boxes = [
  [0, 0, 100, 80],
  [0, -200, 100, 100],
  [0, -80, 100, 80],
  [0, 600, 100, 80],
  [0, 601, 100, 80],
  [0, 10, 0, 80],
]

function drawState({ next, pick }) {
  return {
    mode: pick(['dialog', 'dialog', 'dialog', 'dialog', 'town']),
    dialogKind: pick(['fort', 'fort', 'fort', 'fort', 'other', undefined]),
    windowToken: 7,
    turn: pick([true, true, false, undefined]),
    fortAreas: pick([
      undefined,
      [],
      ...Array(8).fill(areas.slice(next(3), 1 + next(4))),
    ]),
  }
}

function play(module, seed) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  const markup = next(9) ? '<div class="mobile-play"></div>' : ''
  return playScreen(
    markup,
    async ({ stage, journal }) => {
      let state = drawState(random)
      stage.addEventListener('click', () => journal.push('page click'))
      const fort = module.createNativeFort({
        root: stage,
        getState: () => state,
        pointer: (...request) => journal.push(request),
      })
      const paint = () => {
        const [width, height] = pick([
          [800, 600],
          [1600, 1200],
          [400, 900],
        ])
        journal.push(module.isNativeFort(state))
        journal.push(fort.paint({ width, height, name: 'game' }))
        journal.push(describe(stage))
      }
      paint()
      await takeSteps(14, random, [
        paint,
        paint,
        () => (state = drawState(random)),
        () => (state = { ...state }),
        () => {
          const { mode } = state
          state = { ...state, mode: 'town' }
          paint()
          state = { ...state, mode }
          paint()
        },
        () => pressSomething(stage, random),
        () => pressSomething(stage, random),
        () => {
          const canvas = stage.querySelector('canvas')
          if (canvas) canvas.dataset.box = JSON.stringify(pick(boxes))
        },
      ])
    },
    { devicePixelRatio: pick([0, 1, 1.5, 2, 3]) },
  )
}

export default function* townRecruitmentCases() {
  yield* series(500, play)
}

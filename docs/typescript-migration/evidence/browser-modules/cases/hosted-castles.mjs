import { describe, releaseScreen, series } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import {
  playScreen,
  pressSomething,
  QuietImage,
  takeSteps,
} from '../screen-play.mjs'

const factions = [
  { id: 0, key: 'core:castle', name: 'Castle' },
  { id: 9, key: 'goonk:goonk', name: 'Goonk <1>' },
  { id: 3, key: 'core:inferno', name: 'Inferno' },
  { id: 12, key: 'mod:unknown', name: 'Unknown' },
]
const seatFields = {
  color: [0, 1, 2, 5, 7],
  human: [true, true, false],
  computer: [true, true, false],
}

const boundary = /<div data-ui-dialog-boundary[^]*$/
const pickerTag = /<dialog id="hosted-castle-picker"[^>]*>/

function drawScenario(random) {
  const { next, pick } = random
  const count = next(5)
  const each = (make) => Array.from({ length: count }, make)
  return pick([
    undefined,
    null,
    {},
    ...Array(12).fill({
      castles: each(() =>
        pick([factions, factions.slice(0, 2), factions, [], null]),
      ),
      seats: pick([
        undefined,
        each(() => pick([null, sample(seatFields, random)])),
        each(() => sample(seatFields, random)),
      ]),
      fixedCastles: pick([undefined, each(() => pick([null, ...factions]))]),
    }),
  ])
}

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  QuietImage.requested = []
  QuietImage.decoded = 0
  return playScreen(
    '<section></section>',
    async ({ stage, journal }) => {
      const root = stage.firstElementChild
      const castles = module.mountHostedCastles(root, pick([true, false]), () =>
        journal.push('roster'),
      )
      const picker = stage.querySelector('dialog')
      const note = () => {
        const [html] = describe(stage)
        journal.push(
          castles.humanSeats,
          castles.factions,
          { kind: picker.dataset.kind, open: picker.open },
          picker.getAttribute('aria-labelledby'),
          picker.querySelector('header button')?.getAttribute('aria-label'),
          html.replace(pickerTag, '<dialog>').replace(boundary, ''),
        )
      }
      const activate = (button) => {
        if (!button) return
        journal.push(castles.activate(button))
        note()
      }
      const pressIn = (area) =>
        activate(pick([...area.querySelectorAll('button')]))
      const update = () => {
        castles.update(drawScenario(random))
        note()
      }
      const press = () => pressIn(picker.open ? picker : stage)
      const stray = () => {
        const button = document.createElement('button')
        const { name, value } = pick([
          { name: 'castleChoice', value: '99' },
          { name: 'castleChoice', value: '0' },
          { name: 'castleSeat', value: '9' },
          { name: 'other', value: '' },
        ])
        button.dataset[name] = value
        activate(button)
      }
      note()
      update()
      await takeSteps(22, random, [
        press,
        press,
        press,
        press,
        press,
        press,
        () => pressIn(stage),
        stray,
        () => next(3) || update(),
        () => castles.setPending(pick([true, false, false])),
        () => {
          castles.setHumanCount(next(6))
          note()
        },
        () => next(4) || pressSomething(stage, random),
      ])
      if (picker.open) picker.close()
      journal.push(QuietImage.requested.length)
      await releaseScreen(address)
    },
    { Image: QuietImage },
  )
}

export default function* hostedCastlesCases() {
  yield* series(400, play)
}

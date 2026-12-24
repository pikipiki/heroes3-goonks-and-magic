import { describe, releaseScreen, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'

const stats = [
  undefined,
  null,
  { attack: 5, defense: 3, damageMin: 1, damageMax: 4, health: 100, speed: 0 },
  { attack: 7, defense: 3, damageMin: 2, damageMax: 6, health: 150, speed: 1 },
]
const upgrade = {
  level: [1, 2, 3, 4],
  qualified: [true, true, false],
  remaining: [0, 1, -1, 5],
  currentStats: stats,
  nextStats: stats,
}
const fleet = {
  stock: [0, 1, 4, -1],
  owned: [0, 1, 3],
  cost: [0, 2500, 1234567],
  canBuy: [true, false],
}
const preview = {
  x: [0, 10, 700],
  y: [0, 20],
  w: [0, 100, 100, 100],
  h: [0, 80, 80, 80],
}
const guild = {
  columns: 2,
  players: [
    { color: 0, name: 'Red', best: { portrait: 1 } },
    { color: 1, name: 'Blue' },
  ],
  rows: [],
}

function drawBlacksmith(random) {
  const { pick } = random
  return pick([
    null,
    undefined,
    ...Array(12).fill({
      ...sample(
        {
          unit: [{ name: 'Ballista & <Bolt>' }, { name: '{Cart}' }, {}],
          cost: [0, 2500, 1234567],
          canBuy: [true, false],
          alreadyOwned: [true, false],
        },
        random,
      ),
      upgrade: pick([null, { remaining: 1, ...sample(upgrade, random) }]),
      fleet: pick([
        undefined,
        { stock: 1, owned: 0, cost: 5, ...sample(fleet, random) },
      ]),
      preview: pick([undefined, sample(preview, random)]),
    }),
  ])
}

const drawState = (random) => ({
  mode: random.pick(['dialog', 'dialog', 'dialog', 'dialog', 'town']),
  dialogKind: random.pick([
    'blacksmith',
    'blacksmith',
    'blacksmith',
    'thieves-guild',
    'other',
  ]),
  blacksmith: drawBlacksmith(random),
  thievesGuild: random.pick([guild, { ...guild, players: [] }]),
})

const addButton = (stage, name) => {
  const panel = stage.querySelector('.town-service')
  if (!panel) return
  const button = document.createElement('button')
  button.setAttribute(name, '')
  panel.append(button)
  button.click()
}

function addIcon(stage, index) {
  const icon = document.createElement('canvas')
  icon.dataset.guildIcon = String(index)
  stage.querySelector('.town-service')?.append(icon)
}

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  const atlases = [undefined, { name: 'first' }, { name: 'second' }]
  return playScreen(
    '<div class="mobile-play"></div>',
    async ({ stage, journal, time }) => {
      let state
      const services = module.createTownServices({
        root: stage,
        command: (...request) => journal.push(request),
      })
      const update = (following) => {
        state = following
        services.update(state)
        journal.push(describe(stage))
      }
      const paint = () => {
        const source = { name: 'game', width: 1600, height: 900 }
        journal.push(services.paint(source))
      }
      paint()
      update(drawState(random))
      await takeSteps(16, random, [
        () => update(drawState(random)),
        () => update(structuredClone(state)),
        () => {
          const open = state
          update({ mode: 'town' })
          update(open)
          paint()
        },
        () => {
          time.now += 80
          paint()
        },
        () => speak(random),
        paint,
        paint,
        () => (time.now += pick([1, 79, 80, 200])),
        () => (globalThis.goonkHeroIconAtlas = pick(atlases)),
        () => addIcon(stage, next(200)),
        () => pressSomething(stage, random),
        () =>
          addButton(
            stage,
            pick([
              'data-service-back',
              'data-service-buy',
              'data-service-fleet-buy',
              'data-other',
            ]),
          ),
      ])
      services.update({ mode: 'town' })
      await releaseScreen(address)
    },
    { goonkHeroIconAtlas: pick(atlases) },
  )
}

export default function* townServicesCases() {
  yield* series(400, play)
}

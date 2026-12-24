import '../style-iterator.mjs'
import { writeFileSync } from 'node:fs'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const drawn = []
const recorder = `export const renderRadar = (host, model) => globalThis.radarDrawn(host, model)
export const disposeRadar = () => globalThis.radarDrawn(null)
`
const texts = [undefined, null, '', 'Orrin', '<b>"&\'</b>', '{Gold} find']
const labels = [
  'Towns',
  'Heroes',
  'Gold',
  'Wood and ore',
  'Rare resources',
  'Obelisks',
  'Artifacts',
  'Army strength',
  'Daily income',
  'Custom <1>',
]
const playerFields = {
  hero: texts,
  heroPortrait: [undefined, null, 0, 4, 1.5],
  creatureId: [undefined, null, 0, 12],
  creature: texts,
  personality: [...texts, 'Builder', 'Warrior', 'Explorer', 'Warrior'],
  primarySkills: [undefined, null, [], [8, 6], [1, 0, 3, 4]],
}

function createData(random) {
  const { next, pick } = random
  const colors = [0, 1, 2, 3, 4, 5, 6, 7, 99].filter(() => next(2))
  const highest = pick([colors.length, colors.length, 9])
  const row = (label) => ({
    label,
    ranks: next(12)
      ? Object.fromEntries(
          colors
            .filter(() => next(8))
            .map((color) => [color, next(12) ? 1 + next(highest) : 0]),
        )
      : undefined,
  })
  const players = colors.map((color) => ({
    color,
    ...sample(playerFields, random),
  }))
  return pick([
    undefined,
    null,
    ...Array(12).fill({
      players: pick([undefined, [], ...Array(9).fill(players)]),
      rows: pick([
        undefined,
        ...Array(8).fill(labels.filter(() => next(4)).map(row)),
      ]),
      primaryIcons: pick([undefined, [], [1, 2, 3, 4], [5, null, 7]]),
    }),
  ])
}

const summarize = (host, model) =>
  host
    ? [
        host.outerHTML,
        model.height,
        model.label,
        model.metrics,
        model.series.map((entry) => ({
          ...entry,
          valueFormatter: [0, 1, 2, 5].map(entry.valueFormatter),
        })),
      ]
    : 'disposed'

function createSteps(random, { guild, stage, panel }) {
  const { next, pick } = random
  const press = () => {
    const tabs = [...panel.querySelectorAll('[data-guild-view]')]
    if (tabs.length) pick(tabs).click()
  }
  const choose = (selector) => {
    const field = pick([...panel.querySelectorAll(selector), null])
    if (!field) return
    field.selectedIndex = next(field.options.length)
    send(field, 'change')
  }
  const data = createData(random)
  return [
    press,
    press,
    press,
    () => choose('[data-guild-player]'),
    () => choose('[data-guild-player]'),
    () => choose('[data-guild-compare]'),
    () => choose('[data-guild-compare]'),
    () => choose('[data-guild-compare]'),
    () => guild.update(createData(random)),
    () => guild.update(data),
    () => guild.update(data),
    () => !next(3) && guild.deactivate(),
    () => speak(random),
    () => (panel.dataset.kind = pick(['thieves-guild', 'thieves-guild', 'x'])),
    () => send(stage, 'change'),
    () => send(panel, 'change'),
    () => panel.click(),
    settle,
    settle,
  ]
}

async function play(module, seed, address) {
  writeFileSync(new URL('./ui/radar-runtime.mjs', address), recorder)
  const random = createRandom(seed * 7919)
  const restore = stubGlobals({
    radarDrawn: (...entry) => drawn.push(summarize(...entry)),
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {
        drawn.push('observer released')
      }
    },
  })
  for (const side of ['clientWidth', 'clientHeight'])
    Object.defineProperty(HTMLElement.prototype, side, {
      configurable: true,
      get() {
        return this.matches('[data-guild-radar]') ? 320 : 0
      },
    })
  speak(random)
  drawn.length = 0
  try {
    return await onStage(
      '<section data-kind="thieves-guild"></section>',
      async (stage) => {
        const [panel] = stage.children
        const guild = module.createThievesGuildView(panel)
        guild.update(createData(random))
        const steps = createSteps(random, { guild, panel, stage })
        const journal = [describe(stage)]
        for (let step = 0; step < 14; step++) {
          await random.pick(steps)()
          journal.push(describe(stage))
        }
        await settle()
        return [journal, [...drawn]]
      },
    )
  } finally {
    for (const side of ['clientWidth', 'clientHeight'])
      delete HTMLElement.prototype[side]
    await releaseScreen(address)
    restore()
  }
}

export default () => series(120, play)

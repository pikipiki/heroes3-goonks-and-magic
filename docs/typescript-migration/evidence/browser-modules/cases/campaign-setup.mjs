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

const page =
  '<div class="mobile-play"></div><nav class="mobile-nav"><button>Fallback</button></nav>'
const names = [undefined, '', 'map.locked', 'Homecoming', '<b>"&\'</b> {x}']

function createCampaign({ next, pick }) {
  const region = () =>
    pick([
      undefined,
      { x: 1, y: 2, w: 0, h: 64 },
      { x: 10, y: 20, w: 300, h: 200 },
    ])
  const list = (make) =>
    next(6) ? Array.from({ length: next(4) }, make) : pick([undefined, null])
  return {
    name: pick(names),
    selected: next(3),
    scenarioName: pick(names),
    scenarioDescription: pick([...names, '{Defend} the coast']),
    canStart: !!next(3),
    bonus: next(3),
    chooseDifficulty: !!next(2),
    difficulty: pick([undefined, 0, 2, 4, 9]),
    mapRect: region(),
    scenarios: list((_unused, index) => ({
      id: index,
      name: pick(names),
      available: !!next(3),
      completed: !next(3),
    })),
    bonuses: list((_unused, index) => ({
      id: index,
      description: pick(names),
      rect: region(),
    })),
  }
}

function createState(random) {
  const { next, pick } = random
  return {
    mode: pick([
      'campaign-scenario',
      'campaign-scenario',
      'campaign-scenario',
      'campaign-intro',
      'campaign-loading',
      'menu',
    ]),
    campaignScenario: next(8) ? createCampaign(random) : null,
    rect: pick([undefined, { x: 3, y: 4, w: 400, h: 300 }]),
  }
}

function paintingTools(journal) {
  const { prototype } = HTMLCanvasElement
  const native = prototype.getContext
  const nativeBox = Element.prototype.getBoundingClientRect
  const context = {}
  for (const name of ['fillRect', 'drawImage'])
    context[name] = (...values) =>
      journal.push([name, context.fillStyle, ...values])
  prototype.getContext = () => context
  return {
    size(width, height) {
      Element.prototype.getBoundingClientRect = () => ({ width, height })
    },
    restore() {
      prototype.getContext = native
      Element.prototype.getBoundingClientRect = nativeBox
    },
  }
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const tools = paintingTools(journal)
  speak(random)
  try {
    return await onStage(page, async (stage) => {
      const [area, navigation] = stage.children
      const command = (...order) => journal.push(order)
      const setup = module.createCampaignSetup({ root: stage, command })
      let state = { mode: 'campaign-scenario' }
      const update = () => setup.update(state)
      const press = (selector) => {
        const buttons = [...area.querySelectorAll(selector)]
        if (!buttons.length) return
        const button = pick(buttons)
        button.focus()
        button.click()
      }
      const steps = [
        () => {
          state = createState(random)
          update()
        },
        update,
        () => {
          const campaignScenario = { ...state.campaignScenario, bonus: next(3) }
          state = { ...state, campaignScenario }
          update()
        },
        () => press('button'),
        () => press('[data-campaign-bonus]'),
        () => press('[data-campaign-start]'),
        ...Array.from({ length: 3 }, () => () => {
          const fields = [...area.querySelectorAll('select')]
          if (!fields.length) return
          const field = pick(fields)
          field.selectedIndex = next(field.options.length)
          field.nextElementSibling?.querySelector('[role=combobox]')?.focus()
          send(field, 'change')
        }),
        () => {
          const scroller = area.querySelector('.campaign-scroll')
          if (scroller) scroller.scrollTop = next(90)
        },
        () => {
          tools.size(next(300), next(300))
          globalThis.devicePixelRatio = pick([undefined, 0, 1, 1.5, 3])
          const width = pick([800, 1600])
          journal.push(setup.paint({ width, height: pick([600, 1200]) }))
        },
        () => navigation.append(document.createElement('i')),
        () => speak(random),
        settle,
      ]
      for (let step = 0; step < 16; step++) {
        await pick(steps)()
        journal.push([
          setup.active,
          area.querySelector('.campaign-scroll')?.scrollTop,
          describe(stage),
        ])
      }
      return journal
    })
  } finally {
    tools.restore()
    await releaseScreen(address)
  }
}

export default () => series(400, play)

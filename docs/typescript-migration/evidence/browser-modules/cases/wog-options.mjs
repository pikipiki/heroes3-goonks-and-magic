import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { localeSession } from '../../../../../generated/web/locale-state.mjs'
import { createRandom } from '../inputs.mjs'
import { settleScreen } from '../screen-play.mjs'
import { createClock } from '../virtual-clock.mjs'

const markup =
  '<div class="menu" style="overflow-y:auto"><div class="lobby-extra-options"><p>Before</p></div></div>'
const lengths = [6, 6, 7, 8, 6, 5, 0]
const everyLength = [73, 74, 90, 91, 92, 93, 120]
const delays = [16, 32, 500, 9999, 10000, 10001]
const modeRule = 73

const createChoices = ({ pick }, length) =>
  Array.from({ length }, () => pick([-1, 0, 1]))

const createState = (random) => {
  const { next, pick } = random
  return {
    mode: pick(['lobby', 'lobby', 'lobby', 'lobby', 'lobby', 'map', undefined]),
    lobbyReady: pick([true, true, true, false, undefined]),
    wogOptionsEditable: pick([true, true, true, true, true, false, undefined]),
    wogOptions: next(9)
      ? createChoices(random, pick(lengths))
      : pick([undefined, null]),
  }
}

const readyState = (random) => ({
  mode: 'lobby',
  lobbyReady: true,
  wogOptionsEditable: true,
  wogOptions: createChoices(random, 6),
})

function createPage(module, stage, { clock, note, random }) {
  const menu = stage.querySelector('.menu')
  Object.defineProperties(menu, {
    scrollHeight: { value: 900 },
    clientHeight: { value: 300 },
  })
  const page = { menu, state: readyState(random) }
  page.options = module.createWogOptions({
    menu,
    onChange() {
      note('change', page.options.pending)
      if (random.next(4)) page.options.update(page.state)
    },
    command(...order) {
      note('command', ...order)
      const [, index, value] = order
      page.asked = { index, value }
    },
  })
  page.look = () =>
    note(page.options.pending, menu.scrollTop, menu.scrollLeft, describe(stage))
  page.show = (...busy) => {
    page.options.observe(page.state)
    page.options.update(page.state, ...busy)
  }
  page.pass = (delay) => clock.runUntil(clock.now + delay)
  return page
}

function createAnswers(page, random) {
  const { next, pick } = random
  const confirm = () => {
    const { asked, state } = page
    if (!asked || !state.wogOptions?.length) return
    const last = state.wogOptions.length - 1
    page.state = {
      ...state,
      wogOptions: state.wogOptions.with(
        Math.min(asked.index, last),
        asked.value,
      ),
    }
    page.show()
  }
  const replace = () => {
    page.state = createState(random)
    if (next(4)) page.options.observe(page.state)
    page.options.update(page.state, ...pick([[], [], [true], [false]]))
  }
  return [
    ...[replace, replace, replace, confirm, confirm],
    () => page.show(),
    () => page.show(true),
    () => page.options.update({ ...page.state, lobbyReady: true }),
    () => {
      page.state = readyState(random)
      page.show()
    },
  ]
}

function createSteps(page, random) {
  const { next, pick } = random
  const { menu } = page
  const choose = () => {
    const kind = next(5) ? ':not(:disabled)' : ''
    const radio = pick([
      ...menu.querySelectorAll(`input[data-wog-option]${kind}`),
    ])
    if (!radio) return
    if (next(3)) radio.focus()
    radio.click()
  }
  return [
    ...[choose, choose, choose, choose],
    ...createAnswers(page, random),
    () => speak(random),
    () => menu.querySelector('[data-ui-accordion-summary],summary')?.click(),
    () => {
      menu.scrollTop = next(300)
      menu.scrollLeft = next(30)
    },
    () => {
      const form = menu.querySelector('.wog-options')
      if (form) send(pick([form, ...form.querySelectorAll('p')]), 'change')
    },
    () => {
      const group = menu.querySelector('.lobby-extra-options')
      if (next(3)) group.append(document.createElement('hr'))
      else group.outerHTML = '<div class="lobby-extra-options"></div>'
    },
    () => page.pass(pick(delays)),
    () => page.pass(pick(delays)),
  ]
}

async function onPage(module, seed, address, action) {
  const random = createRandom(seed)
  const clock = createClock({ rounds: 6 })
  const journal = []
  const note = (...event) => journal.push([clock.now, ...event])
  const restore = clock.install({
    requestAnimationFrame: (frame) => clock.plan(16, frame),
  })
  const noteError = ({ error }) => note('page error', error?.name)
  window.addEventListener('error', noteError)
  speak(random)
  try {
    return await onStage(markup, async (stage) => {
      const page = createPage(module, stage, { clock, note, random })
      await action(page, random, note)
      return journal
    })
  } finally {
    window.removeEventListener('error', noteError)
    restore()
    await releaseScreen(address)
  }
}

const play = (module, seed, address) =>
  onPage(module, seed, address, async (page, random, note) => {
    const steps = createSteps(page, random)
    page.show()
    await settleScreen()
    page.look()
    for (let turn = 0; turn < 24; turn++) {
      try {
        await random.pick(steps)()
      } catch (error) {
        note('refused', error.name)
      }
      await settleScreen()
      page.look()
    }
    await page.pass(20000)
    page.look()
    page.options.update(page.state)
    await settleScreen()
    page.look()
  })

const showEverything = (length) => (module, address) =>
  onPage(module, length, address, async (page, random) => {
    page.state.wogOptions = createChoices(random, length)
    if (length > modeRule) page.state.wogOptions[modeRule] = random.next(6)
    for (const language of ['fr', 'en']) {
      localeSession.language = language
      page.show()
      await settleScreen()
      page.look()
    }
    const rule = length > modeRule ? modeRule : 3
    page.menu.querySelector(`[data-wog-option="${rule}"][value="1"]`).click()
    await settleScreen()
    page.look()
  })

function* cases() {
  yield* series(400, play)
  for (const length of everyLength)
    yield [`${length} rules`, showEverything(length)]
}

export default Object.assign(cases, { apart: true })

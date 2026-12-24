import { setImmediate as afterRejections } from 'node:timers/promises'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const option = (value, label) => `<option value="${value}">${label}</option>`
const factions = [
  option(-1, 'Random'),
  option(0, 'Castle'),
  option(1, 'Tower'),
  option(9, 'Goonk &amp; co'),
].join('')
const counts = [1, 2, 3].map((count) => option(count, count)).join('')
const fields = [
  `<label>Map<select id="mobile-map-select">${option(1, 'One')}${option(2, 'Two')}${option(3, '&lt;Three&gt;')}</select></label>`,
  `<label>Castle<select id="mobile-faction-select">${factions}</select></label>`,
  `<label>Level<select id="mobile-difficulty">${['Easy', 'Normal', 'Hard', 'Expert', 'Impossible'].map((name, index) => option(index, name)).join('')}</select></label>`,
  `<label><span class="lobby-player-label">Red</span><select data-player-castle="0">${factions}</select></label>`,
  `<label><span class="lobby-player-label"></span> Blue <select data-player-castle="1">${factions}</select></label>`,
  `<label>Income<select data-player-income="0">${option(100, '100 %')}${option(85, '85 %')}</select></label>`,
  `<label>New players<select data-custom-players>${counts}</select></label>`,
  `<label>New humans<select data-custom-humans>${counts}</select></label>`,
  `<label>New size<select data-custom-size>${option(36, 'Small')}${option(72, 'Medium')}</select></label>`,
]
const keys = ['core:castle', 'wog:goonk', undefined, 'tower']

function createState({ next, pick }) {
  const map = (index) => ({
    index,
    name: pick(['Alpha', 'Çédille', '000 - x', undefined]),
    scenario: pick([undefined, 'Saved map']),
    path: pick([undefined, `Maps/${index}`]),
    width: pick([36, 72, undefined]),
    height: 72,
    players: pick([undefined, 2, 4]),
    humanSeats: pick([undefined, 1, 3]),
    castleChoice: pick([undefined, true, false]),
    humanCastleChoices: pick([undefined, 0, 2]),
  })
  const known = () =>
    next(5)
      ? [0, 1, 9].map((faction) => ({ id: faction, key: pick(keys) }))
      : undefined
  return {
    mode: pick(['lobby', 'lobby', 'lobby', 'lobby', 'load', 'menu']),
    maps: next(7) ? [1, 2, 3].slice(next(2)).map(map) : undefined,
    players: next(5)
      ? [{ color: 0, factions: known() }, { color: '1' }]
      : undefined,
    factions: known(),
    selectedMap: pick([undefined, 'Alpha', 'Autosave']),
    lobbyHumanCount: pick([undefined, 1, 2]),
    customMap: !next(4),
    customMapOptions: pick([
      undefined,
      { players: 3, humans: 2, size: 36, levels: 1 },
    ]),
  }
}

function stubPage({ next }, journal) {
  const waiting = []
  const failing = new Set()
  const { prototype } = HTMLDialogElement
  const saved = { ...Object.getOwnPropertyDescriptors(prototype) }
  const nativeDecode = HTMLImageElement.prototype.decode
  prototype.showModal = function showModal() {
    this.open = true
  }
  prototype.close = function close() {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  HTMLImageElement.prototype.decode = function decode() {
    const path = this.getAttribute('src')
    if (!next(9)) failing.add(path)
    return new Promise((resolve, reject) =>
      waiting.push(() => (failing.has(path) ? reject(new Error()) : resolve())),
    )
  }
  Element.prototype.scrollIntoView = function scrollIntoView(options) {
    journal.push(['scroll', this.dataset.choiceValue, options])
  }
  const clock = createClock()
  const restoreGlobals = clock.install({
    CSS: { escape: String },
    fetch: async () => ({ ok: true, json: async () => ({ previews: {} }) }),
  })
  return {
    pass: (duration) => clock.runUntil(clock.now + duration),
    release(count) {
      for (const settleImage of waiting.splice(0, count)) settleImage()
    },
    restore() {
      restoreGlobals()
      delete Element.prototype.scrollIntoView
      HTMLImageElement.prototype.decode = nativeDecode
      for (const name of ['showModal', 'close'])
        if (saved[name]) Object.defineProperty(prototype, name, saved[name])
        else delete prototype[name]
    },
  }
}

function fieldSteps(random, stage) {
  const { next, pick } = random
  const anyField = () =>
    pick([...stage.querySelectorAll('select:not(.lobby-picker select)')])
  return [
    () => {
      const field = anyField()
      if (field) field.disabled = !next(2)
    },
    () => {
      const field = anyField()
      if (field) field.dataset.updating = String(!next(2))
    },
    () => {
      const field = anyField()
      if (field) field.closest('label').hidden = !next(3)
    },
    () => anyField()?.closest('label').remove(),
    () => stage.insertAdjacentHTML('beforeend', pick(fields)),
    () => anyField()?.lastElementChild?.remove(),
    () => {
      const last = anyField()?.lastElementChild
      if (last) last.disabled = !last.disabled
    },
    () => {
      const field = anyField()
      if (!field) return
      field.selectedIndex = next(field.options.length)
      send(field, 'change')
    },
  ]
}

function playerSteps({ pick }, stage) {
  const press = (selector) => {
    const buttons = [...stage.querySelectorAll(selector)]
    if (!buttons.length) return
    const button = pick(buttons)
    button.focus()
    button.click()
  }
  return [
    () => press('.lobby-choice-card'),
    () => press('.lobby-choice-card'),
    () => press('.lobby-choice-card'),
    () => press('[data-counter]'),
    () => press('[data-setup-choice]'),
    () => press('[data-choice-value]'),
    () => press('[data-choice-value]'),
    () => press('[data-picker-close],[data-picker-back]'),
    () => {
      const dialog = stage.querySelector('dialog')
      if (dialog) send(dialog, 'cancel')
    },
    () => {
      const search = stage.querySelector('input[type=search]')
      if (!search) return
      search.value = pick(['', 'o', 'tw', 'absent'])
      send(search, 'input')
    },
  ]
}

function watchLateErrors() {
  const late = []
  const record = ({ name }) => late.push(name)
  process.on('unhandledRejection', record)
  return {
    late,
    stop: () => process.off('unhandledRejection', record),
  }
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const page = stubPage(random, journal)
  const errors = watchLateErrors()
  speak(random)
  try {
    const previews = new URL('./scenario-preview.mjs', address)
    await (await import(previews)).warmScenarioPreviews()
    const markup = fields.filter(() => next(4)).join('')
    return await onStage(markup, async (stage) => {
      let state = createState(random)
      let scenarioPending = false
      stage.addEventListener('change', ({ target }) =>
        journal.push([target.tagName, target.value]),
      )
      const choices = module.createLobbyChoices({
        menu: stage,
        getState: () => state,
        ...(next(3) ? { isScenarioPending: () => scenarioPending } : {}),
      })
      const update = () => choices.update(state)
      const steps = [
        () => {
          state = createState(random)
          update()
        },
        update,
        update,
        () => {
          scenarioPending = !next(3)
          update()
        },
        () => page.release(next(9)),
        () => page.release(99),
        () => speak(random),
        () => {
          if (!stage.querySelector('.lobby-choice-card[aria-busy=true]'))
            stage.querySelector('dialog')?.remove()
        },
        ...fieldSteps(random, stage),
        ...playerSteps(random, stage),
        ...playerSteps(random, stage),
      ]
      state.mode = 'lobby'
      update()
      for (let step = 0; step < 24; step++) {
        await pick(steps)()
        await page.pass(pick([0, 100, 400]))
        journal.push(describe(stage))
      }
      page.release(999)
      await page.pass(1000)
      await afterRejections()
      journal.push(describe(stage), ['late errors', ...errors.late])
      return journal
    })
  } finally {
    errors.stop()
    page.restore()
    await releaseScreen(address)
  }
}

export default () => series(150, play)

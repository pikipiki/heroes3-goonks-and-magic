import {
  createMapRequest,
  type LobbyCommand,
  type MapRequestState,
} from './lobby-map-request.mjs'
import {
  updatePlayerOptions,
  type LobbyPlayer,
} from './lobby-player-options.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  createAccordion,
  renderMarkup,
  setClickHandler,
} from './ui/material-components.mjs'

export interface LobbyState extends MapRequestState {
  readonly players?: readonly LobbyPlayer[]
}

interface LobbyOptions<State extends LobbyState> {
  readonly menu: Element
  readonly getState: () => State
  readonly command: LobbyCommand
  readonly onChange: (state?: State | null) => void
}

const draftKey = 'heroes-goonk.lobby-draft'
const mapSizes = [36, 72, 108, 144]
const formMarkup = `<summary>Random map generator</summary><div class="lobby-panel-body"><p class="lobby-help">Choose your options above, then generate and start a new adventure.</p><label>Players on the new map<select data-custom-players>${[2, 3, 4, 5, 6, 7, 8].map((count) => `<option>${count}</option>`).join('')}</select></label><label>Human players on the new map (hotseat)<select data-custom-humans><option>1</option><option>2</option></select></label><label>Map size<select data-custom-size><option value=36>Small</option><option value=72>Medium</option><option value=108>Large</option><option value=144 selected>XL</option></select></label><label class="lobby-checkbox"><input type=checkbox data-custom-underground><span>Underground level</span></label><p class="lobby-help">Terrain is generated when the adventure starts. This starts a new game using these settings.</p><button type=button class=primary data-custom-generate>Generate and start</button></div>`

const elementIn = <Kind extends Element>(parent: Element, selector: string) =>
  required(parent.querySelector<Kind>(selector), `lobby ${selector}`)

const listOf = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : []

const between = (low: number, value: number, high: number) =>
  Math.max(low, Math.min(high, value))

function createMapForm(menu: Element) {
  const form = createAccordion({
    parent: menu.querySelector('.lobby-extra-options') || menu,
    className: 'custom-game-options lobby-panel',
    markup: formMarkup,
  })
  const players = elementIn<HTMLSelectElement>(form, '[data-custom-players]')
  const humans = elementIn<HTMLSelectElement>(form, '[data-custom-humans]')
  const size = elementIn<HTMLSelectElement>(form, '[data-custom-size]')
  const underground = elementIn<HTMLInputElement>(
    form,
    '[data-custom-underground]',
  )

  function fillHumans() {
    const previous = humans.value
    renderMarkup(
      humans,
      Array.from(
        { length: Number(players.value) },
        (_unused, index) => `<option>${index + 1}</option>`,
      ).join(''),
    )
    humans.value = Number(previous) <= humans.options.length ? previous : '1'
  }

  function restoreDraft() {
    try {
      const saved =
        new URL(location.href).searchParams.get('custom-game') ||
        sessionStorage.getItem(draftKey) ||
        'null'
      const draft = listOf(JSON.parse(saved))
      if (draft.length < 4) return

      const count = between(2, Number(draft[0]) || 2, 8)
      players.value = String(count)
      fillHumans()
      humans.value = String(between(1, Number(draft[1]) || 1, count))
      if (mapSizes.includes(Number(draft[2]))) size.value = String(draft[2])

      underground.checked = Number(draft[3]) === 1
    } catch {}
  }

  players.onchange = fillHumans
  restoreDraft()

  return {
    form,
    generate: elementIn<HTMLButtonElement>(form, '[data-custom-generate]'),
    values: (): [number, number, number, number] => [
      Number(players.value),
      Number(humans.value),
      Number(size.value),
      underground.checked ? 1 : 0,
    ],
  }
}

type MapForm = ReturnType<typeof createMapForm>

function translateForm({ form, generate }: MapForm) {
  const french = getLanguage() === 'fr'
  const label = french ? 'Générer et commencer' : 'Generate and start'
  if (generate.textContent !== label) generate.textContent = label

  elementIn(form, '.lobby-panel-body > .lobby-help').textContent = french
    ? 'Choisis les options ci-dessus, puis génère une carte et commence une nouvelle aventure.'
    : 'Choose your options above, then generate and start a new adventure.'
  required(generate.previousElementSibling, 'random map note').textContent =
    french
      ? 'Le terrain est généré au lancement. Cette action commence une nouvelle partie avec ces réglages.'
      : 'Terrain is generated when the adventure starts. This starts a new game using these settings.'
}

export function createLobbyOptions<State extends LobbyState>({
  menu,
  getState,
  command,
  onChange,
}: LobbyOptions<State>) {
  const isBlocked = () =>
    elementIn<HTMLButtonElement>(menu, '[data-ui=begin]').disabled

  const request = createMapRequest({ getState, isBlocked, command, onChange })
  let mapForm: MapForm | null = null

  function mountForm() {
    const mounted = createMapForm(menu)
    setClickHandler(mounted.generate, () => {
      const faction = menu.querySelector<HTMLSelectElement>(
        '#mobile-faction-select',
      )
      request.generate([...mounted.values(), Number(faction?.value || -1)])
    })

    return mounted
  }

  return {
    observe: request.observe,
    abandon: request.abandon,
    get pending() {
      return request.pending
    },
    get starting() {
      return request.starting
    },
    get error() {
      return request.error
    },
    update(state: State, changingScenario = false) {
      if (state.mode !== 'lobby') return

      const current = mapForm?.form.isConnected ? mapForm : mountForm()
      mapForm = current
      const { form, generate } = current
      const { pending } = request
      generate.disabled = pending || !state.lobbyReady || isBlocked()
      translateForm(current)
      generate.setAttribute('aria-busy', String(pending))
      for (const input of form.querySelectorAll<
        HTMLSelectElement | HTMLInputElement
      >('select,input'))
        input.disabled = pending

      updatePlayerOptions(
        menu,
        state.players,
        command,
        pending || changingScenario || !state.lobbyReady,
      )
    },
  }
}

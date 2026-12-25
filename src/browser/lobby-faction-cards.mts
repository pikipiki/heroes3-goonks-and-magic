import { factionArt, factionArtPaths } from './faction-art.mjs'
import {
  choiceTitle,
  elementIn,
  optionsOf,
  replaceText,
  writeText,
  type LobbyChoiceState,
  type LobbyControl,
  type LobbyControls,
  type LobbyOption,
  type OpenPicker,
} from './lobby-choice-source.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, setClickHandler } from './ui/material-components.mjs'

interface CardArt {
  label: string
  key?: string | null
  shownKey?: string
}

interface FactionCardOptions {
  readonly controls: LobbyControls
  readonly artwork: FactionArtwork
  readonly getState: () => LobbyChoiceState
  readonly isScenarioPending: () => boolean
  readonly open: OpenPicker
}

type FactionArtwork = ReturnType<typeof createFactionArtwork>

const cardMarkup =
  '<h3></h3><button type="button" class="lobby-choice-card" aria-haspopup="dialog"><figure class="lobby-faction-art"></figure><span><small>Starting faction</small><strong>Choose…</strong><em>Choose castle <span aria-hidden="true">›</span></em></span></button>'

export function createFactionArtwork(getState: () => LobbyChoiceState) {
  const missing = new Set<string>()
  const images = new Map<string, HTMLImageElement>()

  function choiceOf(select: HTMLSelectElement, value: string) {
    const { players, factions } = getState()
    const player = players?.find(
      ({ color }) => String(color) === select.dataset.playerCastle,
    )

    const isChosen = (faction: { readonly id: number }) =>
      String(faction.id) === value

    const key =
      player?.factions?.find(isChosen)?.key ?? factions?.find(isChosen)?.key

    return { id: value, key: key?.split(':').at(-1) ?? null }
  }

  const pathsOf = (select: HTMLSelectElement, value: string) =>
    factionArtPaths(choiceOf(select, value)).filter(
      (path) => !missing.has(path),
    )

  async function decodeImage(image: HTMLImageElement) {
    try {
      await image.decode()
    } catch {
      missing.add(required(image.getAttribute('src'), 'faction image source'))
    }
  }

  return {
    pathsOf,
    markup: (select: HTMLSelectElement, value: string) =>
      factionArt(choiceOf(select, value), missing),
    forgetMissing: () => missing.clear(),
    async decode(host: Element) {
      const known = missing.size
      await Promise.all([...host.querySelectorAll('img')].map(decodeImage))

      return missing.size === known
    },
    preload(select: HTMLSelectElement, options: readonly LobbyOption[]) {
      for (const { value } of options)
        for (const url of pathsOf(select, value)) {
          if (images.has(url)) continue

          const image = new Image()
          image.src = url
          images.set(url, image)
          void image.decode().catch(() => {})
        }
    },
  }
}

function showHeading(
  host: Element,
  select: HTMLSelectElement,
  mode: string | undefined,
) {
  const heading = elementIn(host, 'h3')
  const { playerCastle } = select.dataset
  if (
    !writeText(heading, choiceTitle(select, mode)) ||
    playerCastle === undefined
  )
    return

  const colour = document.createElement('i')
  colour.className = 'lobby-player-colour'
  colour.dataset.playerColour = playerCastle
  colour.setAttribute('aria-hidden', 'true')
  heading.prepend(colour)
}

export function createFactionCards({
  controls,
  artwork,
  getState,
  isScenarioPending,
  open,
}: FactionCardOptions) {
  const records = new WeakMap<Element, CardArt>()

  function mount(host: HTMLElement, select: HTMLSelectElement) {
    if (host.dataset.control === 'castle') return

    host.dataset.control = 'castle'
    renderMarkup(host, cardMarkup)
    setClickHandler(elementIn(host, 'button'), () => open(select))
  }

  function wantedArt(
    select: HTMLSelectElement,
    choice: LobbyOption | undefined,
  ) {
    if (!choice || isScenarioPending()) return null

    return `art:${artwork.pathsOf(select, choice.value).join('|')}`
  }

  async function loadArt(
    select: HTMLSelectElement,
    control: LobbyControl,
    record: CardArt,
    key: string,
  ) {
    const button = elementIn(control.host, 'button')
    const illustration = document.createElement('div')
    renderMarkup(illustration, artwork.markup(select, select.value))
    const figure = elementIn(illustration, 'figure')
    const complete = await artwork.decode(figure)
    if (controls.get(select) !== control || record.key !== key) return

    if (!complete) {
      update(select, control, optionsOf(select))

      return
    }

    elementIn(button, 'figure').replaceWith(figure)
    record.shownKey = key
    replaceText(elementIn(button, 'strong'), record.label)
  }

  function update(
    select: HTMLSelectElement,
    control: LobbyControl,
    options: readonly LobbyOption[],
  ) {
    const { host } = control
    mount(host, select)
    showHeading(host, select, getState().mode)
    const button = elementIn<HTMLButtonElement>(host, 'button')
    button.disabled = select.disabled || !options.length
    const choice = options.find((option) => option.value === select.value)
    const key = wantedArt(select, choice)
    const record = records.get(button) ?? { label: '' }
    records.set(button, record)
    if (choice) record.label = choice.label

    if (choice && key && record.shownKey === key)
      writeText(elementIn(button, 'strong'), choice.label)

    if (record.key === key) return

    record.key = key
    if (key && record.shownKey !== key)
      void loadArt(select, control, record, key)
  }

  return { update }
}

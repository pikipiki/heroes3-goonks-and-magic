import { factionArt, factionArtPaths } from './faction-art.mjs'
import {
  choiceTitle,
  elementIn,
  optionsOf,
  replaceText,
  writeText,
} from './lobby-choice-source.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, setClickHandler } from './ui/material-components.mjs'
const cardMarkup =
  '<h3></h3><button type="button" class="lobby-choice-card" aria-haspopup="dialog"><figure class="lobby-faction-art"></figure><span><small>Starting faction</small><strong>Choose…</strong><em>Choose castle <span aria-hidden="true">›</span></em></span></button>'
export function createFactionArtwork(getState) {
  const missing = new Set()
  const images = new Map()
  function choiceOf(select, value) {
    const { players, factions } = getState()
    const player = players?.find(
      ({ color }) => String(color) === select.dataset.playerCastle,
    )
    const isChosen = (faction) => String(faction.id) === value
    const key =
      player?.factions?.find(isChosen)?.key ?? factions?.find(isChosen)?.key
    return { id: value, key: key?.split(':').at(-1) ?? null }
  }
  const pathsOf = (select, value) =>
    factionArtPaths(choiceOf(select, value)).filter(
      (path) => !missing.has(path),
    )
  async function decodeImage(image) {
    try {
      await image.decode()
    } catch {
      missing.add(required(image.getAttribute('src'), 'faction image source'))
    }
  }
  return {
    pathsOf,
    markup: (select, value) => factionArt(choiceOf(select, value), missing),
    forgetMissing: () => missing.clear(),
    async decode(host) {
      const known = missing.size
      await Promise.all([...host.querySelectorAll('img')].map(decodeImage))
      return missing.size === known
    },
    preload(select, options) {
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
function showHeading(host, select, mode) {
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
}) {
  const records = new WeakMap()
  function mount(host, select) {
    if (host.dataset.control === 'castle') return
    host.dataset.control = 'castle'
    renderMarkup(host, cardMarkup)
    setClickHandler(elementIn(host, 'button'), () => open(select))
  }
  function wantedArt(select, choice) {
    if (!choice || isScenarioPending()) return null
    return `art:${artwork.pathsOf(select, choice.value).join('|')}`
  }
  async function loadArt(select, control, record, key) {
    const illustration = document.createElement('div')
    renderMarkup(illustration, artwork.markup(select, select.value))
    const figure = elementIn(illustration, 'figure')
    const complete = await artwork.decode(figure)
    if (controls.get(select) !== control || record.key !== key) return
    if (!complete) {
      update(select, control, optionsOf(select))
      return
    }
    const button = elementIn(control.host, 'button')
    elementIn(button, 'figure').replaceWith(figure)
    record.shownKey = key
    replaceText(elementIn(button, 'strong'), record.label)
  }
  function update(select, control, options) {
    const { host } = control
    mount(host, select)
    showHeading(host, select, getState().mode)
    const button = elementIn(host, 'button')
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

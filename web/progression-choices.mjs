import { artifactPictures } from './engine/engine-pictures.mjs'
import { progressionOrders } from './engine/hero-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  buildShell,
  careerKind,
  mountPanel,
  patchPanel,
  renderOffers,
  selectedIndex,
  structureOf,
} from './progression-page.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
const atlasCell = 96
const atlasColumns = 8
const iconSize = 64
if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./progression.css', import.meta.url).href
  document.head.append(link)
}
export function paintProgressionArtifacts(root) {
  const { atlas, cells } = artifactPictures()
  if (!atlas || !cells) return
  for (const canvas of root.querySelectorAll('[data-progression-icon]')) {
    const artifact = Number(canvas.dataset['progressionIcon'])
    const cell = cells.get(artifact)
    const painted = canvas._atlas === atlas && canvas._id === artifact
    if (cell === undefined || painted) continue
    required(canvas.getContext('2d'), 'artifact canvas').drawImage(
      atlas,
      (cell % atlasColumns) * atlasCell,
      Math.floor(cell / atlasColumns) * atlasCell,
      atlasCell,
      atlasCell,
      0,
      0,
      iconSize,
      iconSize,
    )
    canvas._atlas = atlas
    canvas._id = artifact
  }
}
const isProgression = (presentation) => Boolean(presentation.progression)
function progressionOf({ mode, dialogPresentation }) {
  return mode === 'dialog' &&
    dialogPresentation &&
    isProgression(dialogPresentation)
    ? dialogPresentation
    : null
}
const startingFamily = ({ choices }) =>
  choices.find((choice) => choice.selected)?.familyId ??
  choices[0]?.familyId ??
  null
function buildPanel(panel, data, family) {
  buildShell(panel, data)
  renderOffers(panel, data.choices, family)
}
function unmountPanel(panel) {
  required(useModalBoundary(panel), 'progression boundary').setOpen(false)
  renderMarkup(panel, '')
  panel.remove()
}
function openChoices({ root, command }, opened) {
  const panel = mountPanel(root, changeFamily, press)
  let data = opened
  let mounted = true
  let family = null
  let requested = null
  let identity = ''
  let signature = ''
  function patch() {
    if (mounted) patchPanel(panel, { data, family, requested })
  }
  function select(index) {
    if (!data.choices[index]?.selectable) return
    requested = selectedIndex(data) === index ? null : index
    progressionOrders.select(command, index, data.queryId)
    patch()
  }
  function changeFamily(event) {
    const field = closestTarget(event, '[data-progression-family]')
    if (!field) return
    family = Number(field.value)
    renderOffers(panel, data.choices, family)
    const index = data.choices.findIndex((choice) => choice.familyId === family)
    if (index >= 0) select(index)
    patch()
  }
  function press(event) {
    const button = closestTarget(event, 'button')
    if (!button || button.disabled) return
    const { progressionChoice } = button.dataset
    const selected = selectedIndex(data)
    if (progressionChoice !== undefined) select(Number(progressionChoice))
    else if (button.hasAttribute('data-progression-cancel'))
      progressionOrders.cancel(command, data.queryId)
    else if (
      button.hasAttribute('data-progression-confirm') &&
      selected >= 0 &&
      requested === null
    ) {
      button.disabled = true
      progressionOrders.confirm(command, selected, data.queryId)
    }
  }
  return {
    panel,
    changeLanguage() {
      if (!panel.isConnected || data.progression !== careerKind) return
      buildPanel(panel, data, family)
      patch()
    },
    receive(next, query) {
      data = next
      if (identity !== query) {
        identity = query
        family = startingFamily(data)
        requested = null
        signature = ''
      }
      if (requested === selectedIndex(data)) requested = null
      const structure = structureOf(data)
      if (signature !== structure) {
        signature = structure
        buildPanel(panel, data, family)
      }
      patch()
    },
    close() {
      mounted = false
      panel.removeEventListener('change', changeFamily)
      panel.removeEventListener('click', press)
      unmountPanel(panel)
    },
  }
}
export function createProgressionChoices(options) {
  let session = null
  window.addEventListener('goonk-language', () => session?.changeLanguage())
  return {
    update(next) {
      const data = progressionOf(next)
      options.root.toggleAttribute('data-progression-choice', Boolean(data))
      if (!data) {
        session?.close()
        session = null
        return false
      }
      session ??= openChoices(options, data)
      session.receive(data, `${next.windowToken}:${data.queryId}`)
      return true
    },
    paint() {
      if (session) paintProgressionArtifacts(session.panel)
      return session !== null
    },
  }
}

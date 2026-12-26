import { bodyMarkup, ruinWarning } from './cave-builder-offers.mjs'
import { required } from './required-value.mjs'
import {
  renderMarkup,
  useScreenComponents,
  useScreenControls,
} from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showBuilderLauncher } from './ui/mui-runtime.mjs'
const panelMarkup =
  '<header><h2>Bâtisseur</h2><button type="button" data-builder-close aria-label="Fermer">✕</button></header><div class="builder-scroll"></div><footer><p role="status"></p><button type="button" data-builder-confirm disabled>Confirmer</button></footer>'
const elementIn = (panel, selector) =>
  required(panel.querySelector(selector), `builder ${selector}`)
function mountPanel(host, press) {
  const panel = document.createElement('section')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-label', 'Bâtisseur')
  renderMarkup(panel, panelMarkup)
  const body = elementIn(panel, '.builder-scroll')
  const status = elementIn(panel, '[role=status]')
  const confirm = elementIn(panel, '[data-builder-confirm]')
  host.append(panel)
  panel.addEventListener('click', press)
  useScreenComponents(panel)
  const boundary = required(useModalBoundary(panel), 'builder boundary')
  return {
    element: panel,
    body,
    status,
    confirm,
    remove() {
      boundary.setOpen(false)
      panel.remove()
    },
  }
}
function statusText({ choice, pending, timedOut }, buildings) {
  if (pending) return 'En attente du jeu…'
  if (timedOut)
    return 'Aucun changement reçu. Vérifie les conditions avant de réessayer.'
  if (!choice) return 'Choisis une action.'
  const building = buildings?.find((item) => item.building === choice.selection)
  const warning =
    ruinWarning(building, buildings) || 'Confirme pour effectuer ce choix.'
  return `${choice.button.textContent} — ${warning}`
}
export function chosenAction(button) {
  const { builderOp, selection, option } = button.dataset
  return {
    button,
    operation: Number(builderOp),
    selection: Number(selection),
    option: Number(option || 0),
  }
}
function paintProgress({ body, status, confirm }, progress, data) {
  const { choice, pending } = progress
  for (const button of body.querySelectorAll('[data-builder-op]'))
    button.setAttribute('aria-pressed', String(button === choice?.button))
  status.textContent = statusText(progress, data.buildings ?? undefined)
  confirm.disabled = !data.canAct || pending || !choice
}
export function createBuilderPage(host, press, openLauncher) {
  let panel = null
  let signature = ''
  function close() {
    panel?.remove()
    panel = null
  }
  return {
    forget() {
      signature = ''
      close()
      disposeMaterialRoot(host, false)
    },
    showLauncher() {
      if (host.querySelector('[data-builder-open]')) return
      close()
      showBuilderLauncher(host, openLauncher)
    },
    show(context) {
      const { revision } = context
      const changed = revision !== signature
      signature = revision
      if (panel && !changed) return false
      if (!panel) {
        disposeMaterialRoot(host, false)
        panel = mountPanel(host, press)
      }
      renderMarkup(panel.body, bodyMarkup(context))
      useScreenControls(panel.body)
      return changed
    },
    focusClose() {
      const mounted = required(panel, 'builder panel')
      elementIn(mounted.element, '[data-builder-close]').focus()
    },
    paint: (progress, data) =>
      paintProgress(required(panel, 'builder panel'), progress, data),
  }
}

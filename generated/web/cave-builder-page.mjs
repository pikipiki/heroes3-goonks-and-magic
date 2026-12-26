import { bodyMarkup, ruinWarning } from './cave-builder-offers.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { translate } from './i18n.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenControls } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import {
  disposeMaterialRoot,
  showBuilderLauncher,
  showCaveBuilderShell,
  updateScreen,
} from './ui/mui-runtime.mjs'
const MODAL_CONTRACT = {
  name: 'cave-builder',
  modal: true,
  close: '[data-builder-close]',
}
const INITIAL_SHELL = { status: '', canConfirm: false }
const elementIn = (panel, selector) =>
  required(panel.querySelector(selector), `builder ${selector}`)
function mountPanel(host, handlers) {
  const panel = document.createElement('section')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('data-ui-screen', MODAL_CONTRACT.name)
  panel.setAttribute('data-ui-app', 'heroes')
  const state = createStateStore(INITIAL_SHELL)
  const { selectOffer, closePanel, confirmOffer } = handlers
  let mountedBody
  function attachBody(body) {
    mountedBody = body
    body.addEventListener('click', selectOffer)
    function detachBody() {
      mountedBody = undefined
      body.removeEventListener('click', selectOffer)
    }
    return detachBody
  }
  host.append(panel)
  showCaveBuilderShell(panel, {
    state,
    attachBody,
    translateStatus: translate,
    onClose: closePanel,
    onConfirm: confirmOffer,
  })
  const body = required(mountedBody, 'builder body')
  const boundary = required(
    useModalBoundary(panel, MODAL_CONTRACT),
    'builder boundary',
  )
  function remove() {
    boundary.setOpen(false)
    disposeMaterialRoot(body, false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }
  return { element: panel, body, state, remove }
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
function paintProgress({ body, state }, progress, data) {
  const { choice, pending } = progress
  for (const button of body.querySelectorAll('[data-builder-op]'))
    button.setAttribute('aria-pressed', String(button === choice?.button))
  const status = statusText(progress, data.buildings ?? undefined)
  const canConfirm = Boolean(data.canAct && !pending && choice)
  updateScreen(() => state.publish({ status, canConfirm }))
}
export function createBuilderPage(host, handlers) {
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
      showBuilderLauncher(host, handlers.openLauncher)
    },
    show(context) {
      const { revision } = context
      const changed = revision !== signature
      signature = revision
      if (panel && !changed) return false
      if (!panel) {
        disposeMaterialRoot(host, false)
        panel = mountPanel(host, handlers)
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

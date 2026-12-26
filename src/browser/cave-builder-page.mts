import { closestTarget } from './closest-target.mjs'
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
import type { CaveBuilderShellState } from '../components/town/CaveBuilderShell/CaveBuilderShell.types.js'
import type { BuilderContext } from './cave-builder-offers.mjs'
import type { BuilderHandlers, Choice } from './cave-builder-page.types.mjs'
import type { BuilderProgress } from './cave-builder-session.types.mjs'
import type {
  BuilderBuilding,
  BuilderData,
} from './engine/cave-builder-schema.mjs'

export type { Choice } from './cave-builder-page.types.mjs'

const OFFER_BUTTON = 'button[data-builder-op]'
const MODAL_CONTRACT = {
  name: 'cave-builder',
  modal: true,
  close: '[data-builder-close]',
}
const INITIAL_SHELL: CaveBuilderShellState = { status: '', canConfirm: false }

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `builder ${selector}`)

function mountPanel(host: HTMLElement, handlers: BuilderHandlers) {
  const panel = document.createElement('section')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('data-ui-screen', MODAL_CONTRACT.name)
  panel.setAttribute('data-ui-app', 'heroes')
  const state = createStateStore(INITIAL_SHELL)
  const { selectOffer, closePanel, confirmOffer } = handlers
  let mountedBody: Element | undefined

  function attachBody(body: Element): () => void {
    mountedBody = body
    body.addEventListener('click', selectOffer)

    function detachBody(): void {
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

  function remove(): void {
    boundary.setOpen(false)
    disposeMaterialRoot(body, false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }

  return { element: panel, body, state, remove }
}

type BuilderPanel = ReturnType<typeof mountPanel>

function statusText(
  { choice, pending, timedOut }: BuilderProgress<Choice>,
  buildings: readonly BuilderBuilding[] | undefined,
  label: string,
) {
  if (pending) return 'En attente du jeu…'

  if (timedOut)
    return 'Aucun changement reçu. Vérifie les conditions avant de réessayer.'

  if (!choice) return 'Choisis une action.'

  const building = buildings?.find((item) => item.building === choice.selection)
  const warning =
    ruinWarning(building, buildings) || 'Confirme pour effectuer ce choix.'

  return `${label} — ${warning}`
}

export function chosenAction(event: Event): Choice | null {
  const body = event.currentTarget
  const button = closestTarget<HTMLButtonElement>(event, OFFER_BUTTON)
  if (!(body instanceof Element) || !button) {
    return null
  }

  const offerIndex = Array.from(body.querySelectorAll(OFFER_BUTTON)).indexOf(
    button,
  )
  if (offerIndex < 0 || button.disabled) {
    return null
  }

  const { builderOp, selection: selected, option: detail } = button.dataset
  const operation = Number(builderOp)
  const selection = Number(selected)
  const option = Number(detail || 0)

  return { offerIndex, operation, selection, option }
}

function paintProgress(
  { body, state }: BuilderPanel,
  progress: BuilderProgress<Choice>,
  data: BuilderData,
) {
  const { choice, pending } = progress
  const buttons = body.querySelectorAll<HTMLButtonElement>(OFFER_BUTTON)
  for (const [offerIndex, button] of buttons.entries()) {
    button.setAttribute(
      'aria-pressed',
      String(offerIndex === choice?.offerIndex),
    )
  }

  const selected = choice ? buttons.item(choice.offerIndex) : null
  const label = selected?.textContent ?? ''
  const status = statusText(progress, data.buildings ?? undefined, label)
  const canConfirm = Boolean(data.canAct && !pending && choice)

  updateScreen(() => state.publish({ status, canConfirm }))
}

export function createBuilderPage(
  host: HTMLElement,
  handlers: BuilderHandlers,
) {
  let panel: BuilderPanel | null = null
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
    show(context: BuilderContext) {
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
    paint: (progress: BuilderProgress<Choice>, data: BuilderData) =>
      paintProgress(required(panel, 'builder panel'), progress, data),
  }
}

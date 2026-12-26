import { closestTarget } from './closest-target.mjs'
import { intactOffersView } from './cave-builder-intact-view.mjs'
import { ruinBodyMarkup, ruinWarning } from './cave-builder-offers.mjs'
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
import type { BuilderHandlers, Choice } from './cave-builder-page.types.mjs'
import type { BuilderProgress } from './cave-builder-session.types.mjs'
import type { BuilderContext } from './cave-builder-view.types.mjs'
import type {
  BuilderBuilding,
  BuilderData,
} from './engine/cave-builder-schema.mjs'

export type { Choice } from './cave-builder-page.types.mjs'

const OFFER_BUTTON = 'button[data-builder-op]'
const ACTIVE_OFFER_BUTTON = `${OFFER_BUTTON}:enabled`
const MODAL_CONTRACT = {
  name: 'cave-builder',
  modal: true,
  close: '[data-builder-close]',
}
const INITIAL_SHELL: CaveBuilderShellState = {
  status: '',
  canConfirm: false,
  selectedIndex: undefined,
}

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
    function chooseNativeOffer(event: Event): void {
      const choice = chosenAction(body, event)
      if (choice) {
        selectOffer(choice, '')
      }
    }

    mountedBody = body
    body.addEventListener('click', chooseNativeOffer)

    function detachBody(): void {
      mountedBody = undefined
      body.removeEventListener('click', chooseNativeOffer)
    }

    return detachBody
  }

  host.append(panel)
  showCaveBuilderShell(panel, {
    state,
    attachBody,
    translateStatus: translate,
    onChoose: selectOffer,
    onClose: closePanel,
    onConfirm: confirmOffer,
  })
  const boundary = required(
    useModalBoundary(panel, MODAL_CONTRACT),
    'builder boundary',
  )

  function nativeBody(): Element | undefined {
    return mountedBody
  }

  function disposeNativeBody(): void {
    if (mountedBody) {
      disposeMaterialRoot(mountedBody, false)
    }
  }

  function remove(): void {
    boundary.setOpen(false)
    disposeNativeBody()
    disposeMaterialRoot(panel, false)
    panel.remove()
  }

  return { element: panel, nativeBody, state, disposeNativeBody, remove }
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

function chosenAction(body: Element, event: Event): Choice | null {
  const target = closestTarget<HTMLButtonElement>(event, ACTIVE_OFFER_BUTTON)
  const buttons = body.querySelectorAll<HTMLButtonElement>(OFFER_BUTTON)

  for (const [offerIndex, button] of buttons.entries()) {
    if (button === target) {
      const { builderOp, selection: selected, option: detail } = button.dataset
      const operation = Number(builderOp)
      const selection = Number(selected)
      const option = Number(detail || 0)

      return { offerIndex, operation, selection, option }
    }
  }

  return null
}

function paintNativeSelection(body: Element, selectedIndex?: number): string {
  const buttons = body.querySelectorAll<HTMLButtonElement>(OFFER_BUTTON)
  for (const [offerIndex, button] of buttons.entries()) {
    button.setAttribute('aria-pressed', String(offerIndex === selectedIndex))
  }

  const selected =
    selectedIndex === undefined ? null : buttons.item(selectedIndex)

  return selected?.textContent ?? ''
}

export function createBuilderPage(
  host: HTMLElement,
  handlers: BuilderHandlers,
) {
  let panel: BuilderPanel | null = null
  let signature = ''
  let selectedLabel = ''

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

      const { state, nativeBody, disposeNativeBody } = panel
      selectedLabel = ''
      if (context.snapshot.ruined) {
        if (state.read().intactView) {
          updateScreen(() => state.publish(INITIAL_SHELL))
        }

        const body = required(nativeBody(), 'builder ruin body')
        renderMarkup(body, ruinBodyMarkup(context))
        useScreenControls(body)
      } else {
        const intactView = intactOffersView(context)
        disposeNativeBody()
        updateScreen(() => state.publish({ ...INITIAL_SHELL, intactView }))
      }

      return changed
    },
    focusClose() {
      const mounted = required(panel, 'builder panel')
      elementIn(mounted.element, '[data-builder-close]').focus()
    },
    setSelectedLabel(label: string): void {
      selectedLabel = label
    },
    paint(progress: BuilderProgress<Choice>, data: BuilderData): void {
      const { state, nativeBody } = required(panel, 'builder panel')
      const { choice, pending } = progress
      const selectedIndex = choice?.offerIndex
      const body = nativeBody()
      const label = body
        ? paintNativeSelection(body, selectedIndex)
        : selectedLabel
      const status = statusText(progress, data.buildings ?? undefined, label)
      const readyToConfirm = data.canAct === true && !pending
      const canConfirm = readyToConfirm && choice !== null
      const next = { ...state.read(), status, canConfirm, selectedIndex }

      updateScreen(() => state.publish(next))
    },
  }
}

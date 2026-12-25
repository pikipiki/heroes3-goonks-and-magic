import { intactOffersView } from './cave-builder-intact-view.mjs'
import { ruinWarning } from './cave-builder-offers.mjs'
import { ruinOffersView } from './cave-builder-ruin-view.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { translate } from './i18n.mjs'
import { required } from './required-value.mjs'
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

const MODAL_CONTRACT = {
  name: 'cave-builder',
  modal: true,
  close: '[data-builder-close]',
}
const EMPTY_PROGRESS = {
  status: '',
  canConfirm: false,
  selectedIndex: undefined,
}

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `builder ${selector}`)

function mountPanel(
  host: HTMLElement,
  handlers: BuilderHandlers,
  initial: CaveBuilderShellState,
) {
  const panel = document.createElement('section')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('data-ui-screen', MODAL_CONTRACT.name)
  panel.setAttribute('data-ui-app', 'heroes')
  const state = createStateStore(initial)
  const { selectOffer, closePanel, confirmOffer } = handlers

  host.append(panel)
  showCaveBuilderShell(panel, {
    state,
    translateStatus: translate,
    onChoose: selectOffer,
    onClose: closePanel,
    onConfirm: confirmOffer,
  })
  const boundary = required(
    useModalBoundary(panel, MODAL_CONTRACT),
    'builder boundary',
  )

  function remove(): void {
    boundary.setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }

  return { element: panel, state, remove }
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

      const offers = context.snapshot.ruined
        ? ruinOffersView(context)
        : intactOffersView(context)
      const next = { ...EMPTY_PROGRESS, offers }
      selectedLabel = ''
      if (!panel) {
        disposeMaterialRoot(host, false)
        panel = mountPanel(host, handlers, next)
      } else {
        const { state } = panel
        updateScreen(() => state.publish(next))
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
    paint(progress: BuilderProgress<Choice>, snapshot: BuilderData): void {
      const { state } = required(panel, 'builder panel')
      const { choice, pending } = progress
      const selectedIndex = choice?.offerIndex
      const status = statusText(
        progress,
        snapshot.buildings ?? undefined,
        selectedLabel,
      )
      const readyToConfirm = snapshot.canAct === true && !pending
      const canConfirm = readyToConfirm && choice !== null
      const next = { ...state.read(), status, canConfirm, selectedIndex }

      updateScreen(() => state.publish(next))
    },
  }
}

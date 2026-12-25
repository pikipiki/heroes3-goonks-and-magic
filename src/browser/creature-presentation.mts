import { creatureOrders, recruitmentOrders } from './engine/town-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  createAdviceAnchor,
  creatureRecruitAdvice,
} from './creature-recruit-advice.mjs'
import { paintPreview, type PreviewSource } from './creature-view-paint.mjs'
import { refreshPrice, refreshPurchase } from './creature-view-purchase.mjs'
import {
  closeView,
  renderView,
  resetSelection,
  type ViewSession,
} from './creature-view-render.mjs'
import {
  isActiveView,
  shownUnit,
  viewSignature,
  type CreatureViewState,
  type ShownUnit,
} from './creature-view-state.mjs'
import { createPanelSwap } from './panel-swap.mjs'
import { createRecruitmentHall } from './recruitment-hall.mjs'
import { required } from './required-value.mjs'
import {
  createPanelMount,
  createUIElement,
  detachUIPanel,
  useCreatureOverview,
  useScreenComponents,
} from './ui/material-components.mjs'
import type { RecruitmentHallOptions } from './recruitment-hall.types.mjs'

export { creatureRecruitAdvice }

const HALL_MODE = 'fort'

interface Point {
  readonly x: number
  readonly y: number
}

export interface CreaturePresentationOptions extends RecruitmentHallOptions {
  readonly pointer: (point: Point, button: number) => void
}

export interface CreaturePresentation {
  readonly focusHallUnit: (unitId: number) => void
  readonly update: (next: CreatureViewState) => void
  readonly paint: (source: PreviewSource) => boolean
}

function requestUpgrade({ command }: ViewSession, button: HTMLButtonElement) {
  button.disabled = true
  button.setAttribute('aria-busy', 'true')
  creatureOrders.upgrade(command, Number(button.dataset['upgrade']))
}

function pressControl(
  session: ViewSession,
  pointer: CreaturePresentationOptions['pointer'],
  event: Event,
) {
  const { command } = session
  const button = closestTarget<HTMLButtonElement>(event, 'button')
  if (!button || button.disabled) return

  const { typeInfo, upgrade, variant, presentationClose } = button.dataset
  if (typeInfo !== undefined) creatureOrders.inspect(command, Number(typeInfo))

  if (upgrade !== undefined) requestUpgrade(session, button)

  if (variant !== undefined) {
    const preview = session.state.previewUnits?.[Number(variant)]?.preview
    if (preview) {
      const { x: left, y: top, w: width, h: height } = preview
      pointer({ x: left + width / 2, y: top + height / 2 }, 1)
    }
  }

  if (presentationClose !== undefined)
    (session.state.mode === 'recruit'
      ? recruitmentOrders
      : creatureOrders
    ).close(command)
}

function updatePurchase(session: ViewSession, unit: ShownUnit) {
  const { navigation, panel, canvases, state } = session
  navigation.classList.add('ui-recruit-actions')
  if (navigation.parentElement !== panel) panel.append(navigation)

  useScreenComponents(panel)
  refreshPurchase(panel, canvases[0], state, unit)
}

function updateView(session: ViewSession, next: CreatureViewState) {
  session.state = next
  const { root, panel, mount, navigation } = session
  const { mode } = next
  const isActive = isActiveView(next)
  if (mode !== 'recruit' && navigation.parentElement === panel) {
    navigation.classList.remove('ui-recruit-actions')
    root.append(navigation)
  }

  mount.toggle(isActive)
  root.dataset['creatureView'] = isActive || mode === HALL_MODE ? mode : ''
  panel.classList.toggle('recruitment-view', mode === 'recruit')
  useCreatureOverview(panel, { mode })
  if (!isActive) {
    closeView(session)

    return
  }

  const unit = shownUnit(next)
  const signature = viewSignature(next, unit)
  resetSelection(session, unit)
  if (signature !== session.signature) renderView(session, unit, signature)

  if (mode === 'recruit') updatePurchase(session, unit)

  session.syncAdvice(next, unit)
  refreshPrice(panel, next, unit)
}

function paintView(session: ViewSession, source: PreviewSource) {
  const { mount, state, canvases, reducedMotion } = session
  if (!mount.mounted) return false

  if (document.hidden) return true

  const frame = {
    source,
    state,
    iconsDirty: false,
    clip: null,
    variants: [],
    reducedMotion: reducedMotion.matches,
  }
  for (const canvas of canvases) paintPreview(canvas, frame)

  return true
}

function createSession(
  { root, command }: CreaturePresentationOptions,
  panel: HTMLElement,
): ViewSession {
  return {
    root,
    command,
    panel,
    mount: createPanelMount(
      panel,
      required(root.querySelector('.mobile-play'), 'game screen'),
    ),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
    navigation: required(root.querySelector('.mobile-nav'), 'navigation'),
    amount: required(
      root.querySelector('.mobile-recruit-amount'),
      'recruit amount',
    ),
    syncAdvice: createAdviceAnchor(panel, root),
    state: {},
    signature: '',
    canvases: [],
    selection: { tab: 'description' },
    detailUnit: undefined,
    disposeDetails: () => {},
  }
}

export function createCreaturePresentation(
  options: CreaturePresentationOptions,
): CreaturePresentation {
  const { root, pointer } = options
  const panel = createUIElement('section')
  panel.classList.add('creature-presentation')
  useScreenComponents(panel)
  panel.setAttribute('aria-label', 'Creature overview')
  const session = createSession(options, panel)
  detachUIPanel(session.amount, root)

  panel.addEventListener('click', (event) =>
    pressControl(session, pointer, event),
  )

  const hall = createRecruitmentHall(options)
  const swapPanels = createPanelSwap([panel, hall.panel])

  function update(next: CreatureViewState): void {
    swapPanels(next.mode === HALL_MODE || isActiveView(next))

    if (next.mode === HALL_MODE) {
      updateView(session, next)
      hall.update(next)
    } else {
      hall.update(next)
      updateView(session, next)
    }
  }

  function paint(source: PreviewSource): boolean {
    return hall.paint(source) || paintView(session, source)
  }

  return { focusHallUnit: hall.focusUnit, update, paint }
}

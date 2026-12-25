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
import { creaturePrices } from './creature-view-texts.mjs'
import {
  createRecruitmentHall,
  type RecruitmentHallOptions,
} from './recruitment-families.mjs'
import { required } from './required-value.mjs'
import {
  createPanelMount,
  createUIElement,
  creatureStatsMarkup,
  detachUIPanel,
  useCreatureOverview,
  useScreenComponents,
} from './ui/material-components.mjs'

export { creatureRecruitAdvice }

interface Point {
  readonly x: number
  readonly y: number
}

export interface CreaturePresentationOptions extends Pick<
  RecruitmentHallOptions,
  'command' | 'openBuildings'
> {
  readonly root: HTMLElement
  readonly pointer: (point: Point, button: number) => void
}

export interface CreaturePresentation {
  readonly focusHallUnit: (unitId: number) => void
  readonly update: (next: CreatureViewState) => void
  readonly paint: (source: PreviewSource) => boolean
}

const passive = { capture: true, passive: true }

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
  const { root, command, hall } = session
  const button = closestTarget<HTMLButtonElement>(event, 'button')
  if (!button || button.disabled) return

  const { typeInfo, upgrade, variant, presentationClose } = button.dataset
  if (button.hasAttribute('data-recruit-all'))
    root.dispatchEvent(new CustomEvent('goonk-recruit-all'))

  if (typeInfo !== undefined) {
    if (session.state.mode === 'fort') hall.rememberScroll()

    creatureOrders.inspect(command, Number(typeInfo))
  }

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

function updateHall(session: ViewSession) {
  const { panel, state, hall } = session
  const recruitAll = required(
    panel.querySelector<HTMLButtonElement>('[data-recruit-all]'),
    'recruit all button',
  )
  recruitAll.disabled = !state.turn
  recruitAll.classList.add('primary')
  hall.update(state)
  session.canvases = hall.canvases
  session.iconsDirty = true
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
  root.dataset['creatureView'] = isActive ? mode : ''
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
  if (mode === 'fort') updateHall(session)
  else refreshPrice(panel, next, unit)
}

function paintView(session: ViewSession, source: PreviewSource) {
  const { mount, panel, state, canvases, iconsDirty, reducedMotion } = session
  if (!mount.mounted) return false

  if (document.hidden) return true

  const isFort = state.mode === 'fort'
  const frame = {
    source,
    state,
    iconsDirty,
    clip: isFort
      ? panel.querySelector('.hall-families')?.getBoundingClientRect()
      : null,
    variants: isFort
      ? (state.fortFamilies || []).flatMap(({ variants }) => variants || [])
      : [],
    reducedMotion: reducedMotion.matches,
  }
  let isComplete = true
  for (const canvas of canvases)
    isComplete = paintPreview(canvas, frame) && isComplete

  if (isFort && isComplete) session.iconsDirty = false

  return true
}

function createSession(
  { root, command, openBuildings }: CreaturePresentationOptions,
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
    hall: createRecruitmentHall({
      panel,
      command,
      prices: creaturePrices,
      stats: creatureStatsMarkup,
      openBuildings,
    }),
    navigation: required(root.querySelector('.mobile-nav'), 'navigation'),
    amount: required(
      root.querySelector('.mobile-recruit-amount'),
      'recruit amount',
    ),
    syncAdvice: createAdviceAnchor(panel, root),
    state: {},
    signature: '',
    canvases: [],
    iconsDirty: true,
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

  const markIcons = () => {
    session.iconsDirty = true
  }

  panel.addEventListener('scroll', markIcons, passive)
  window.addEventListener('resize', markIcons, { passive: true })
  for (const name of ['pointerup', 'click', 'focusin'])
    panel.addEventListener(name, markIcons, passive)

  panel.addEventListener('click', (event) =>
    pressControl(session, pointer, event),
  )

  return {
    focusHallUnit: session.hall.focusUnit,
    update: (next) => updateView(session, next),
    paint: (source) => paintView(session, source),
  }
}

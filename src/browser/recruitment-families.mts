import { creaturePreviews } from './engine/engine-pictures.mjs'
import { creatureOrders, recruitmentOrders } from './engine/town-orders.mjs'
import { fortPreviewSources } from './creature-preview-source.mjs'
import { bindPress } from './mobile-press.mjs'
import {
  showDetail,
  type HallDetailActions,
} from './recruitment-hall-detail.mjs'
import {
  removeHallLayout,
  restoreHallHeader,
} from './recruitment-hall-layout.mjs'
import {
  formsOf,
  formUnit,
  listOf,
  markSelectedForm,
  showStock,
} from './recruitment-hall-forms.mjs'
import { hallMarkup } from './recruitment-hall-markup.mjs'
import { createPreview, type HallPreview } from './recruitment-hall-preview.mjs'
import {
  readScroll,
  resizeHallRows,
  restoreScroll,
  type HallScroll,
} from './recruitment-hall-rows.mjs'
import {
  findUnit,
  preferredUnit,
  recruitmentFamilies,
  recruitMaximum,
  signatureOf,
  type HallState,
  type HallUnit,
  type RecruitmentFamily,
} from './recruitment-stock.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  renderMarkup,
  useScreenComponents,
} from './ui/material-components.mjs'

export { recruitmentFamilies, recruitMaximum }

export interface RecruitmentHallOptions extends Pick<
  HallDetailActions,
  'prices' | 'stats'
> {
  readonly panel: HTMLElement
  readonly command: (
    action: number,
    level?: number,
    unit?: number,
    amount?: number,
  ) => void
  readonly openBuildings?:
    | ((
        building: number,
        name: string | null | undefined,
        unit: number,
      ) => void)
    | null
    | undefined
}

export interface RecruitmentHall {
  readonly update: (next: HallState) => void
  readonly focusUnit: (unitId: number) => void
  readonly rememberScroll: () => void
  readonly reset: () => void
  readonly canvases: HTMLCanvasElement[]
}

interface PendingPurchase {
  readonly id: number
  readonly count: number | undefined
  readonly armies: string | undefined
  readonly started: number
}

interface HallSession extends RecruitmentHallOptions {
  readonly preview: HallPreview
  readonly rows: ResizeObserver
  lastTap: { readonly id: number; readonly time: number } | null
  state: HallState
  families: readonly RecruitmentFamily[]
  selectedId: number | null
  amount: number
  signature: string
  pending: PendingPurchase | null
  savedScroll: HallScroll | null
}

const selectedUnit = ({ families, selectedId }: HallSession) =>
  required(findUnit(families, selectedId), 'selected creature')

const unlockBuilding = ({ state }: HallSession, unit: HallUnit) =>
  state.buildings?.find((building) => building.id === unit.requiredBuildingId)

function renderSelection(session: HallSession): void {
  const { panel, state, prices, stats, openBuildings } = session
  markSelectedForm(panel, session.selectedId)
  const unit = selectedUnit(session)
  const slots = state.armies?.[0]?.slots
  const maximum = recruitMaximum(unit, state.resources)
  session.amount = Math.min(maximum, Math.max(1, session.amount))
  showDetail(
    required(panel.querySelector<HTMLElement>('.hall-detail'), 'hall detail'),
    {
      unit,
      amount: session.amount,
      maximum,
      pending: !!session.pending,
      turn: !!state.turn,
      hasRoom:
        !slots?.length || slots.some((slot) => !slot || slot.id === unit.id),
      canUnlock:
        !unit.built && !!unlockBuilding(session, unit) && !!openBuildings,
      resourceTypes: state.resourceTypes,
    },
    {
      prices,
      stats,
      adjust(change) {
        const { families, selectedId, amount, state: latest } = session
        session.amount = change(
          amount,
          recruitMaximum(findUnit(families, selectedId), latest.resources),
        )
        renderSelection(session)
      },
      activate: (canUnlock) => activatePurchase(session, canUnlock),
    },
  )
}

function activatePurchase(session: HallSession, canUnlock: boolean): void {
  const { command, openBuildings, preview } = session
  const unit = selectedUnit(session)
  if (canUnlock) {
    const building = required(unlockBuilding(session, unit), 'dwelling')
    openBuildings?.(building.id, unit.name, unit.id)

    return
  }

  preview.cancel()
  recruitmentOrders.selectCreature(command, unit.level, unit.id)
  session.pending = {
    id: unit.id,
    count: unit.count,
    armies: JSON.stringify(session.state.armies),
    started: Date.now(),
  }
  renderSelection(session)
  recruitmentOrders.recruitCreatures(
    command,
    unit.level,
    unit.id,
    session.amount,
  )
}

function select(session: HallSession, unitId: number): void {
  if (session.selectedId === unitId) return

  session.selectedId = unitId
  session.amount = 1
  session.preview.schedule(selectedUnit(session))
  renderSelection(session)
}

function pressForm(session: HallSession, button: HTMLButtonElement): void {
  const { lastTap, panel, preview, command } = session
  const unitId = formUnit(button)
  const time = performance.now()
  const isDoubleTap =
    lastTap?.id === unitId &&
    time - lastTap.time < 450 &&
    session.selectedId === unitId
  if (!isDoubleTap) {
    session.lastTap = { id: unitId, time }
    select(session, unitId)

    return
  }

  session.lastTap = null
  session.savedScroll = readScroll(required(listOf(panel), 'families'))
  preview.cancel()
  creatureOrders.inspect(command, unitId)
}

function bindLayout(session: HallSession): void {
  const { panel, rows } = session
  for (const button of formsOf(panel)) {
    bindPress(button, () => pressForm(session, button))
    button.addEventListener('focus', () => select(session, formUnit(button)))
  }

  const list = required(listOf(panel), 'families')
  list.addEventListener(
    'scroll',
    () => {
      const app = panel.closest<HTMLElement>('#mobile-app')
      if (app?.dataset['mode'] === 'fort')
        session.savedScroll = readScroll(list)
    },
    { passive: true },
  )
  rows.disconnect()
  rows.observe(list)
}

function rebuildLayout(session: HallSession): HallScroll | null {
  const { panel, families, prices, state } = session
  const old = panel.querySelector('.hall-layout')
  const scroll = old
    ? readScroll(required(listOf(old), 'families'))
    : session.savedScroll
  if (old) removeHallLayout(old)
  else session.savedScroll = null

  const layout = createUIElement('div')
  layout.classList.add('hall-layout')
  panel.append(layout)
  renderMarkup(layout, hallMarkup(families, prices, state.resourceTypes))
  bindLayout(session)

  return scroll
}

const isAnswered = (
  { state, families }: HallSession,
  { id: unitId, count, armies, started }: PendingPurchase,
) =>
  findUnit(families, unitId)?.count !== count ||
  JSON.stringify(state.armies) !== armies ||
  Date.now() - started > 5000

function showSelection(session: HallSession): void {
  const { families, selectedId } = session
  if (findUnit(families, selectedId)) {
    renderSelection(session)

    return
  }

  const unit = preferredUnit(families)
  if (unit) select(session, unit.id)
}

function updateHall(session: HallSession, next: HallState): void {
  const { panel, command } = session
  restoreHallHeader(panel, () => creatureOrders.close(command))
  session.state = next
  next.previewUnits = fortPreviewSources(
    next.previewUnits,
    creaturePreviews().rects,
  )
  session.families = recruitmentFamilies(next)
  if (session.pending && isAnswered(session, session.pending))
    session.pending = null

  const signature = signatureOf(session.families)
  let scroll: HallScroll | null = null
  if (signature !== session.signature || !panel.querySelector('.hall-layout')) {
    session.signature = signature
    scroll = rebuildLayout(session)
  }

  showStock(panel, session.families)
  showSelection(session)
  resizeHallRows(panel)
  if (scroll) restoreScroll(required(listOf(panel), 'families'), scroll)
}

export function createRecruitmentHall(
  options: RecruitmentHallOptions,
): RecruitmentHall {
  const { panel, command } = options
  useScreenComponents(panel)
  const session: HallSession = {
    ...options,
    preview: createPreview(command),
    rows: new ResizeObserver(() => resizeHallRows(panel)),
    lastTap: null,
    state: {},
    families: [],
    selectedId: null,
    amount: 1,
    signature: '',
    pending: null,
    savedScroll: null,
  }

  return {
    update: (next) => updateHall(session, next),
    focusUnit(unitId) {
      const button = panel.querySelector<HTMLButtonElement>(
        `[data-family-select="${unitId}"]`,
      )
      if (!button) return

      select(session, unitId)
      button.focus({ preventScroll: true })
    },
    rememberScroll() {
      const list = listOf(panel)
      if (list) session.savedScroll = readScroll(list)
    },
    reset() {
      session.lastTap = null
      session.preview.cancel()
      session.rows.disconnect()
      session.signature = ''
      session.pending = null
      session.selectedId = null
      session.savedScroll = null
    },
    get canvases() {
      return [
        ...panel.querySelectorAll<HTMLCanvasElement>(
          '[data-hall-preview],[data-hall-icon]',
        ),
      ]
    },
  }
}

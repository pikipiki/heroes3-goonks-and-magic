import { fortPreviewSources } from './creature-preview-source.mjs'
import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import { headerMarkup, layoutMarkup } from './recruitment-hall-markup.mjs'
import {
  readScroll,
  resizeHallRows,
  restoreScroll,
} from './recruitment-hall-rows.mjs'
import type { HallScroll } from './recruitment-hall-rows.mjs'
import { createPurchase, partOf } from './recruitment-purchase.mjs'
import type { HallOptions, HallSession } from './recruitment-purchase.mjs'
import { recruitmentFamilies } from './recruitment-stock.mjs'
import type { FortFamily, FortState } from './recruitment-stock.mjs'
import {
  createUIElement,
  renderMarkup,
  restoreMovedActions,
  useScreenComponents,
} from './ui/material-components.mjs'

export { recruitMaximum, recruitmentFamilies } from './recruitment-stock.mjs'

const doubleTapLimit = 450
const purchaseLimit = 5000

function restoreRecruitmentHeader({ command, panel }: HallOptions) {
  if (!panel.querySelector('.hall-return-dock')) return
  const { textContent: title } = partOf(panel, '.creature-view-head h2')
  const { textContent: label } = partOf(panel, '[data-recruit-all]')
  renderMarkup(panel, headerMarkup(title, label))
  partOf(panel, '[data-recruit-all]').classList.add('primary')
  bindPress(partOf(panel, '[data-presentation-close]'), () => command(43))
}

function settlePurchase(session: HallSession) {
  const { families, pending, state } = session
  if (!pending) return
  const unit = families
    .flatMap(({ variants }) => variants)
    .find((entry) => entry.id === pending.id)
  if (
    unit?.count !== pending.count ||
    JSON.stringify(state.armies) !== pending.armies ||
    Date.now() - pending.started > purchaseLimit
  )
    session.pending = null
}

function readFort(session: HallSession, next: FortState) {
  session.state = next
  next.previewUnits = fortPreviewSources(
    next.previewUnits,
    window.goonkCreaturePreviewRects,
  )
  session.families = recruitmentFamilies(next)
  settlePurchase(session)
}

function removeLayout(layout: Element) {
  restoreMovedActions(layout)
  for (const canvas of layout.querySelectorAll('canvas')) {
    canvas.width = 0
    canvas.height = 0
  }
  layout.remove()
}

function drawStock(panel: Element, { count, level }: FortFamily) {
  const line = panel.querySelector(`[data-family-stock="${level}"]`)
  const available = count === 1 ? 'disponible' : 'disponibles'
  const text = `${count} ${getLanguage() === 'fr' ? available : 'available'}`
  if (line && line.textContent !== text) line.textContent = text
}

const familiesKey = (families: readonly FortFamily[]) =>
  JSON.stringify(
    families.map(({ label, level, variants }) => [
      level,
      label,
      variants.map(({ built, id: unitId, name }) => [unitId, built, name]),
    ]),
  )

function firstUnit(families: readonly FortFamily[]) {
  const family =
    families.find(({ variants }) => variants.some(({ built }) => built)) ||
    families[0]
  return (
    family?.variants.filter(({ built }) => built).at(-1) || family?.variants[0]
  )
}

function createTaps() {
  let last: { readonly unitId: number; readonly time: number } | null = null
  return {
    forget() {
      last = null
    },
    completes(unitId: number, selectedId: number | null) {
      const time = performance.now()
      const repeated =
        last?.unitId === unitId && time - last.time < doubleTapLimit
      const complete = repeated && selectedId === unitId
      last = complete ? null : { unitId, time }
      return complete
    },
  }
}

function bindForms(
  panel: Element,
  press: (unitId: number) => void,
  select: (unitId: number) => void,
) {
  for (const form of panel.querySelectorAll<HTMLButtonElement>(
    '[data-family-select]',
  )) {
    const chosen = () => Number(form.dataset['familySelect'])
    bindPress(form, () => press(chosen()))
    form.addEventListener('focus', () => select(chosen()))
  }
}

function showSelected(
  { families, selectedId }: HallSession,
  purchase: ReturnType<typeof createPurchase>,
) {
  const known = families.some(({ variants }) =>
    variants.some((unit) => unit.id === selectedId),
  )
  const first = known ? undefined : firstUnit(families)
  if (known) purchase.render()
  else if (first) purchase.select(first.id)
}

const createSession = (): HallSession => ({
  state: {},
  families: [],
  selectedId: null,
  amount: 1,
  pending: null,
})

const isFortOpen = (panel: Element) =>
  panel.closest<HTMLElement>('#mobile-app')?.dataset['mode'] === 'fort'

function appendLayout(
  { panel, prices }: HallOptions,
  { families, state }: HallSession,
) {
  const layout = createUIElement('div')
  layout.classList.add('hall-layout')
  panel.append(layout)
  renderMarkup(
    layout,
    layoutMarkup(families, (unit) => prices(unit, 1, state.resourceTypes)),
  )
}

export function createRecruitmentHall(options: HallOptions) {
  const { command, panel } = options
  useScreenComponents(panel)
  const rowObserver = new ResizeObserver(() => resizeHallRows(panel))
  const session = createSession()
  const purchase = createPurchase(options, session)
  const taps = createTaps()
  let signature = ''
  let savedScroll: HallScroll | null = null

  function pressForm(unitId: number) {
    if (!taps.completes(unitId, session.selectedId)) {
      purchase.select(unitId)
      return
    }
    savedScroll = readScroll(partOf(panel, '.hall-families'))
    purchase.stopPreview()
    command(42, unitId)
  }

  function bindLayout() {
    bindForms(panel, pressForm, purchase.select)
    const list = partOf(panel, '.hall-families')
    const remember = () => {
      if (isFortOpen(panel)) savedScroll = readScroll(list)
    }
    list.addEventListener('scroll', remember, { passive: true })
    rowObserver.disconnect()
    rowObserver.observe(list)
  }

  function rebuild() {
    const key = familiesKey(session.families)
    const old = panel.querySelector('.hall-layout')
    if (key === signature && old) return null
    signature = key
    const scroll = old ? readScroll(partOf(old, '.hall-families')) : savedScroll
    if (old) removeLayout(old)
    else savedScroll = null
    appendLayout(options, session)
    bindLayout()
    return scroll
  }

  return {
    update(next: FortState) {
      restoreRecruitmentHeader(options)
      readFort(session, next)
      const scroll = rebuild()
      for (const family of session.families) drawStock(panel, family)
      showSelected(session, purchase)
      resizeHallRows(panel)
      if (scroll) restoreScroll(partOf(panel, '.hall-families'), scroll)
    },
    focusUnit(unitId: number) {
      const form = panel.querySelector<HTMLElement>(
        `[data-family-select="${unitId}"]`,
      )
      if (!form) return
      purchase.select(unitId)
      form.focus({ preventScroll: true })
    },
    rememberScroll() {
      const list = panel.querySelector('.hall-families')
      if (list) savedScroll = readScroll(list)
    },
    reset() {
      taps.forget()
      purchase.stopPreview()
      rowObserver.disconnect()
      signature = ''
      session.pending = null
      session.selectedId = null
      savedScroll = null
    },
    get canvases() {
      const icons = '[data-hall-preview],[data-hall-icon]'
      return [...panel.querySelectorAll<HTMLCanvasElement>(icons)]
    },
  }
}

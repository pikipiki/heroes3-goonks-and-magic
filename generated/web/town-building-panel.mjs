import { getLanguage } from './locale-state.mjs'
import {
  actionsMarkup,
  detailMarkup,
  projectMarkup,
  sideMarkup,
} from './town-building-detail.mjs'
import { buildingListMarkup } from './town-building-list.mjs'
import {
  buildingCards,
  findBuilding,
  isWide,
  visibleBuildings,
} from './town-building-model.mjs'
import { required } from './required-value.mjs'
import {
  renderMarkup,
  useActionDock,
  useScreenControls,
} from './ui/material-components.mjs'
import { readMessage, showBuildingCompletion } from './ui/mui-runtime.mjs'
const detailRegion = '.building-detail'
const scrollRegions = [
  '.building-list',
  detailRegion,
  '.building-project [data-ui-stepper]',
]
export const sheetOf = (body) => body.closest('.mobile-sheet')
export const listOf = (body) =>
  required(body.querySelector('.building-list'), 'building list')
function completedCreature({ unlockRoute }, building) {
  if (unlockRoute && building?.id === unlockRoute.id && building.built) {
    return unlockRoute.name ?? ''
  }
  return undefined
}
function buildingMarkup({ body, view, artwork }, state, building) {
  const project = projectMarkup(view, state, building, isWide(body))
  const detail = detailMarkup(artwork, view, state, building)
  const side = sideMarkup(artwork, state, building)
  return `<div class="building-content">${project}${detail}</div>${side}`
}
function mountCompletion(panel, creatureName) {
  const side = required(
    panel.querySelector('.building-side-info'),
    'building side',
  )
  const host = document.createElement('div')
  const label = readMessage('buildingCompletion.label', getLanguage())
  side.append(host)
  showBuildingCompletion(host, { label, creatureName })
}
function canGoBack(view, completed) {
  const { unlockRoute, project, selected } = view
  if (completed) return false
  return !unlockRoute || (project !== null && selected !== project.id)
}
function createDock(sheet, markup) {
  const dock = document.createElement('footer')
  dock.className = 'building-actions'
  renderMarkup(dock, markup)
  sheet.append(dock)
  useActionDock(dock, { surface: 'plain' })
  return dock
}
function watchToggles(panel, view, signal) {
  const goal = panel.querySelector('.building-project')
  goal?.addEventListener(
    'toggle',
    () => {
      view.projectExpanded = goal.open
    },
    { signal },
  )
  const locked = panel.querySelector('.building-locked')
  if (!locked) return
  if (locked.open !== view.lockedOpen) locked.open = view.lockedOpen
  locked.addEventListener(
    'toggle',
    () => {
      if (locked.isConnected) view.lockedOpen = locked.open
    },
    { signal },
  )
}
function pressHandler(press) {
  return ({ target }) => {
    const button = target instanceof Element && target.closest('button')
    if (button && !button.disabled) press(button)
  }
}
function createScroll(body) {
  return {
    captureScroll: () => ({
      top: body.scrollTop,
      regions: scrollRegions.map((selector) => ({
        selector,
        top: body.querySelector(selector)?.scrollTop ?? 0,
      })),
    }),
    restoreScroll({ top, regions }, resetDetail = false) {
      body.scrollTop = top
      for (const region of regions) {
        const node = body.querySelector(region.selector)
        const reset = resetDetail && region.selector === detailRegion
        if (node) node.scrollTop = reset ? 0 : region.top
      }
    },
  }
}
function panelFor(body, building) {
  const known =
    !building && sheetOf(body)?.dataset['buildingView'] === 'list'
      ? body.querySelector('.building-menu')
      : null
  const panel = known || document.createElement('div')
  panel.className = 'building-menu'
  return panel
}
function describeSheet({ dataset }, panel, building, view, completed) {
  dataset['buildingView'] = building ? 'detail' : 'list'
  dataset['buildingProject'] = String(
    !!panel.querySelector('.building-project'),
  )
  dataset['buildingCompleted'] = String(completed)
  dataset['buildingBack'] = String(!!building && canGoBack(view, completed))
}
export function createBuildingPanel(parts, press) {
  const { body, view, artwork, getState } = parts
  let dock
  let events
  const handleClick = pressHandler(press)
  function changeCategory({ target, currentTarget }) {
    if (!(target instanceof HTMLSelectElement)) return
    view.filter = target.value
    view.lockedOpen = false
    queueMicrotask(() => {
      if (!(currentTarget instanceof Element && currentTarget.isConnected))
        return
      render(getState())
      listOf(body).scrollTop = 0
      requestAnimationFrame(() =>
        body
          .querySelector('.building-category-filter [role=combobox]')
          ?.focus({ preventScroll: true }),
      )
    })
  }
  function removeDock() {
    dock?.remove()
    dock = undefined
  }
  function render(state) {
    const cards = buildingCards(visibleBuildings(state.buildings))
    const building = view.unlockRoute
      ? findBuilding(state, view.selected)
      : cards.find((card) => card.id === view.selected)
    const panel = panelFor(body, building)
    events?.abort()
    events = new AbortController()
    const { signal } = events
    const creatureName = completedCreature(view, building)
    const completed = creatureName !== undefined
    const markup = building
      ? buildingMarkup(parts, state, building)
      : buildingListMarkup(artwork, view, state, cards)
    renderMarkup(panel, markup, { stable: !building })
    if (completed) {
      mountCompletion(panel, creatureName)
    }
    removeDock()
    const sheet = sheetOf(body)
    if (sheet) describeSheet(sheet, panel, building, view, completed)
    if (body.firstElementChild !== panel) body.replaceChildren(panel)
    useScreenControls(panel)
    if (building && sheet)
      dock = createDock(sheet, actionsMarkup(artwork, view, state, building))
    panel.addEventListener('change', changeCategory, { signal })
    watchToggles(panel, view, signal)
    panel.addEventListener('click', handleClick, { signal })
    dock?.addEventListener('click', handleClick)
  }
  return {
    render,
    removeDock,
    ...createScroll(body),
    contains: (element) => body.contains(element) || !!dock?.contains(element),
    controls: (selector) => [
      ...body.querySelectorAll(selector),
      ...(dock?.querySelectorAll(selector) ?? []),
    ],
    stop: () => events?.abort(),
  }
}

import { getLanguage } from './locale-state.mjs'
import { buildingDock } from './town-building-dock.mjs'
import { buildingProject, sideMarkup } from './town-building-detail.mjs'
import { buildingDetailContent } from './town-building-detail-content.mjs'
import { buildingListMarkup } from './town-building-list.mjs'
import { buildingListContent } from './town-building-list-content.mjs'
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
import {
  disposeMaterialRoot,
  readMessage,
  showBuildingCompletion,
  showTownBuildingContent,
  showTownBuildingDetail,
  showTownBuildingDock,
  showTownBuildingList,
} from './ui/mui-runtime.mjs'

import type { TownBuildingDockProps } from '../components/town/TownBuildingDock/TownBuildingDock.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  BuildingCard,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

export interface ScrollPositions {
  readonly top: number
  readonly regions: readonly {
    readonly selector: string
    readonly top: number
  }[]
}

export interface PanelParts {
  readonly body: HTMLElement
  readonly view: ConstructionView
  readonly artwork: BuildingArtwork
  readonly getState: () => ConstructionState
}

export type PanelPress = (button: HTMLButtonElement) => void

export interface BuildingPanel {
  readonly render: (state: ConstructionState) => void
  readonly controls: (selector: string) => readonly HTMLElement[]
  readonly contains: (element: Element) => boolean
  readonly captureScroll: () => ScrollPositions
  readonly restoreScroll: (
    positions: ScrollPositions,
    resetDetail?: boolean,
  ) => void
  readonly stop: () => void
  readonly removeDock: () => void
}

const detailRegion = '.building-detail'
const scrollRegions = [
  '.building-list',
  detailRegion,
  '.building-project [data-ui-stepper]',
]

export const sheetOf = (body: Element) =>
  body.closest<HTMLElement>('.mobile-sheet')

export const listOf = (body: Element) =>
  required(body.querySelector('.building-list'), 'building list')

function completedCreature(
  { unlockRoute }: ConstructionView,
  building: BuildingCard | undefined,
): string | undefined {
  if (unlockRoute && building?.id === unlockRoute.id && building.built) {
    return unlockRoute.name ?? ''
  }

  return undefined
}

function mountCompletion(
  panel: Element,
  creatureName: string | undefined,
): void {
  if (creatureName === undefined) {
    return
  }

  const side = required(
    panel.querySelector('.building-side-info'),
    'building side',
  )
  const host = document.createElement('div')
  const label = readMessage('buildingCompletion.label', getLanguage())
  side.append(host)
  showBuildingCompletion(host, { label, creatureName })
}

function buildingMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: BuildingCard,
) {
  const side = sideMarkup(artwork, state, building)

  return `<div class="building-content"></div>${side}`
}

function mountProject(
  panel: Element,
  { body, view }: PanelParts,
  state: ConstructionState,
  building: BuildingCard,
): Element {
  const host = required(
    panel.querySelector('.building-content'),
    'building content',
  )
  const project = buildingProject(view, state, building, isWide(body))
  showTownBuildingContent(host, project)

  return host
}

function canGoBack(view: ConstructionView, completed: boolean) {
  const { unlockRoute, project, selected } = view
  if (completed) return false

  return !unlockRoute || (project !== null && selected !== project.id)
}

function createDock(sheet: HTMLElement, props: TownBuildingDockProps) {
  const dock = document.createElement('footer')
  dock.className = 'building-actions'
  showTownBuildingDock(dock, props)
  sheet.append(dock)
  useActionDock(dock, { surface: 'plain' })

  return dock
}

function pressHandler(press: PanelPress) {
  return ({ target }: Event) => {
    const button = target instanceof Element && target.closest('button')
    if (button && !button.disabled) press(button)
  }
}

function createScroll(body: HTMLElement) {
  return {
    captureScroll: (): ScrollPositions => ({
      top: body.scrollTop,
      regions: scrollRegions.map((selector) => ({
        selector,
        top: body.querySelector(selector)?.scrollTop ?? 0,
      })),
    }),
    restoreScroll({ top, regions }: ScrollPositions, resetDetail = false) {
      body.scrollTop = top
      for (const region of regions) {
        const node = body.querySelector(region.selector)
        const reset = resetDetail && region.selector === detailRegion
        if (node) node.scrollTop = reset ? 0 : region.top
      }
    },
  }
}

function panelFor(body: HTMLElement, building: BuildingCard | undefined) {
  const known =
    !building && sheetOf(body)?.dataset['buildingView'] === 'list'
      ? body.querySelector<HTMLElement>('.building-menu')
      : null
  const panel = known || document.createElement('div')
  panel.className = 'building-menu'

  return panel
}

function describeSheet(
  { dataset }: HTMLElement,
  panel: Element,
  building: BuildingCard | undefined,
  view: ConstructionView,
  completed: boolean,
) {
  dataset['buildingView'] = building ? 'detail' : 'list'
  dataset['buildingProject'] = String(
    !!panel.querySelector('.building-project'),
  )
  dataset['buildingCompleted'] = String(completed)
  dataset['buildingBack'] = String(!!building && canGoBack(view, completed))
}

function mountBuildingList(
  panel: Element,
  { artwork, view }: PanelParts,
  state: ConstructionState,
  cards: readonly BuildingCard[],
): Element {
  const host = listOf(panel)

  function lockChanged(open: boolean): void {
    if (host.isConnected) {
      view.lockedOpen = open
    }
  }

  const content = buildingListContent(artwork, view, state, cards, lockChanged)
  showTownBuildingList(host, content)

  return host
}

function mountBuildingDetail(
  panel: Element,
  { artwork, view }: PanelParts,
  state: ConstructionState,
  building: BuildingCard,
): Element {
  const host = required(panel.querySelector(detailRegion), 'building detail')
  const detail = buildingDetailContent(artwork, view, state, building)
  showTownBuildingDetail(host, detail)

  return host
}

function categoryHandler(
  { body, getState, view }: PanelParts,
  render: BuildingPanel['render'],
): (event: Event) => void {
  return function changeCategory({ target, currentTarget }: Event): void {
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
          .querySelector<HTMLElement>(
            '.building-category-filter [role=combobox]',
          )
          ?.focus({ preventScroll: true }),
      )
    })
  }
}

export function createBuildingPanel(
  parts: PanelParts,
  press: PanelPress,
): BuildingPanel {
  const { body, view, artwork } = parts
  let dock: HTMLElement | undefined
  let events: AbortController | undefined
  let contentHost: Element | null = null
  let projectHost: Element | null = null
  const handleClick = pressHandler(press)
  const changeCategory = categoryHandler(parts, render)

  function removeDock() {
    disposeMaterialRoot(dock ?? null, false)
    dock?.remove()
    dock = undefined
  }

  function stop(): void {
    events?.abort()
    disposeMaterialRoot(contentHost, false)
    contentHost = null
    disposeMaterialRoot(projectHost, false)
    projectHost = null
  }

  function render(state: ConstructionState) {
    const cards = buildingCards(visibleBuildings(state.buildings))
    const building = view.unlockRoute
      ? findBuilding(state, view.selected)
      : cards.find((card) => card.id === view.selected)
    const panel = panelFor(body, building)
    stop()
    events = new AbortController()
    const { signal } = events
    const creatureName = completedCreature(view, building)
    const markup = building
      ? buildingMarkup(artwork, state, building)
      : buildingListMarkup(view, cards)
    renderMarkup(panel, markup, { stable: !building })
    if (building) {
      projectHost = mountProject(panel, parts, state, building)
    }

    mountCompletion(panel, creatureName)

    removeDock()
    const sheet = sheetOf(body)
    if (sheet)
      describeSheet(sheet, panel, building, view, creatureName !== undefined)

    if (body.firstElementChild !== panel) body.replaceChildren(panel)

    useScreenControls(panel)
    contentHost = building
      ? mountBuildingDetail(panel, parts, state, building)
      : mountBuildingList(panel, parts, state, cards)

    if (building && sheet)
      dock = createDock(sheet, buildingDock(artwork, view, state, building))

    panel.addEventListener('change', changeCategory, { signal })
    panel.addEventListener('click', handleClick, { signal })
    dock?.addEventListener('click', handleClick)
  }

  return {
    render,
    removeDock,
    ...createScroll(body),
    contains: (element) => body.contains(element) || !!dock?.contains(element),
    controls: (selector) => [
      ...body.querySelectorAll<HTMLElement>(selector),
      ...(dock?.querySelectorAll<HTMLElement>(selector) ?? []),
    ],
    stop,
  }
}

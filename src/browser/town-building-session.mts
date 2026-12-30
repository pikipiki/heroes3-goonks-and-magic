import { plainGameText } from './game-text.mjs'
import { createTimer } from './timed-wait.mjs'
import { createBuildingArtwork } from './town-building-artwork.mjs'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import { createBuildingCommands } from './town-building-commands.mjs'
import { findBuilding, isWide, projectFor } from './town-building-model.mjs'
import type {
  BuildingProject,
  ConstructionState,
  ConstructionView,
  UnlockRoute,
} from './town-building-model.mjs'
import { createBuildingPanel, listOf, sheetOf } from './town-building-panel.mjs'
import type { BuildingPanel } from './town-building-panel.mjs'
import type { TownAsset } from './town-portrait.mjs'

export interface TownBuildingMenuOptions {
  readonly body: HTMLElement
  readonly getState: () => ConstructionState
  readonly asset: TownAsset
  readonly canOpen: (route: UnlockRoute | null) => boolean
  readonly openSheet: (kind: string, title: string) => void
  readonly closeSheet: () => void
  readonly command: (action: number, buildingId: number | null) => void
  readonly notify: (message: string) => void
}

const focusedAttributes = [
  'data-building-action',
  'data-building-improve',
  'data-building-prerequisite',
  'data-building-project-step',
  'data-building-id',
  'data-building-tab',
]

const focus = (element: Element | null | undefined) => {
  if (element instanceof HTMLElement) element.focus({ preventScroll: true })
}

const createView = (): ConstructionView => ({
  tab: 'unbuilt',
  filter: '',
  selected: null,
  lockedOpen: false,
  projectExpanded: undefined,
  unlockRoute: null,
  project: null,
  construction: undefined,
})

function createProjects(view: ConstructionView) {
  const projects = new Map<number | null | undefined, BuildingProject>()

  return {
    clear: () => projects.clear(),
    recall: (state: ConstructionState) =>
      projects.get(state.armyTownId) ?? null,
    remember(state: ConstructionState, project: BuildingProject | null) {
      view.project = project
      const { armyTownId } = state
      if (view.unlockRoute || !Number.isInteger(armyTownId)) return

      if (project) projects.set(armyTownId, project)
      else projects.delete(armyTownId)
    },
  }
}

export interface Session {
  readonly options: TownBuildingMenuOptions
  readonly view: ConstructionView
  readonly artwork: BuildingArtwork
  readonly projects: ReturnType<typeof createProjects>
  readonly confirmation: ReturnType<typeof createTimer>
  readonly panel: BuildingPanel
  signature: string | undefined
  listScroll: number
}

export function clearConstruction({ confirmation, view }: Session) {
  confirmation.stop()
  view.construction = undefined
}

function completeConstruction(session: Session, state: ConstructionState) {
  const { options, view, projects } = session
  if (view.construction === undefined) return

  const completed = findBuilding(state, view.construction)
  if (!completed?.built) return

  clearConstruction(session)
  if (view.project) {
    const goal = view.project.id
    view.selected = goal
    if (!view.unlockRoute && completed.id === goal)
      projects.remember(state, null)

    options.body.scrollTop = 0
  }

  options.notify(`Bâtiment construit · ${plainGameText(completed.name)}`)
}

function renderInPlace({ panel }: Session, state: ConstructionState) {
  const positions = panel.captureScroll()
  const { activeElement } = document
  const focused =
    activeElement && panel.contains(activeElement) ? activeElement : null
  const attribute = focusedAttributes.find((name) =>
    focused?.hasAttribute(name),
  )
  const value = attribute && focused?.getAttribute(attribute)
  panel.render(state)
  panel.restoreScroll(positions)
  if (!attribute) return

  const controls = panel.controls(`[${attribute}]`)
  focus(controls.find((node) => node.getAttribute(attribute) === value))
}

export function update(session: Session, state: ConstructionState) {
  completeConstruction(session, state)
  const { turn, buildings } = state
  const { construction } = session.view
  const wide = isWide(session.options.body)
  const next = JSON.stringify([turn, buildings, construction, wide])
  if (next === session.signature) return

  session.signature = next
  renderInPlace(session, state)
}

function select(
  { options, view, panel }: Session,
  state: ConstructionState,
  buildingId: number,
) {
  const positions = panel.captureScroll()
  const step = '[data-building-project-step]'
  const fromStep = document.activeElement?.closest(step)
  view.selected = buildingId
  panel.render(state)
  panel.restoreScroll(positions, true)
  const target = fromStep
    ? `[data-building-project-step="${buildingId}"]`
    : '.building-detail h3'
  focus(options.body.querySelector(target))
}

export function goBack(session: Session) {
  const { options, view, projects, panel, listScroll } = session
  const { body, getState } = options
  const { selected, project } = view
  if (selected === null) return false

  if (project && selected !== project.id) {
    select(session, getState(), project.id)

    return true
  }

  if (view.unlockRoute) return false

  if (project) projects.remember(getState(), null)

  view.selected = null
  panel.render(getState())
  body.scrollTop = listScroll
  listOf(body).scrollTop = listScroll
  const tile = body.querySelector(`[data-building-id="${selected}"]`)
  const grail = '[data-building-grail]'
  focus(tile?.getClientRects().length ? tile : body.querySelector(grail))

  return true
}

function showFromTop(
  { options, panel }: Session,
  state: ConstructionState,
  focused: string,
) {
  const { body } = options
  panel.render(state)
  body.scrollTop = 0
  focus(body.querySelector(focused))
}

function createCommands(
  options: TownBuildingMenuOptions,
  view: ConstructionView,
  getSession: () => Session,
) {
  return createBuildingCommands({
    ...options,
    view,
    back: () => goBack(getSession()),
    select: (state, buildingId) => select(getSession(), state, buildingId),
    remember: (state, project) =>
      getSession().projects.remember(state, project),
    showTab(state, tab) {
      view.tab = tab
      view.lockedOpen = false
      const chosen = '[data-building-tab][aria-selected=true]'
      showFromTop(getSession(), state, chosen)
    },
    showBuilding(state, buildingId) {
      view.selected = buildingId ?? null
      if (view.selected === null) return

      const session = getSession()
      session.listScroll = listOf(options.body).scrollTop
      showFromTop(session, state, '.building-detail h3')
    },
    startConstruction(state, building) {
      const session = getSession()
      view.construction = building.id
      session.confirmation.start()
      update(session, state)
    },
  })
}

export function createSession(options: TownBuildingMenuOptions): Session {
  const { body, getState, notify } = options
  const view = createView()
  const artwork = createBuildingArtwork(options.asset)
  const press = createCommands(options, view, () => session)
  const session: Session = {
    options,
    view,
    artwork,
    projects: createProjects(view),
    confirmation: createTimer(8000, () => {
      clearConstruction(session)
      update(session, getState())
      notify('Construction non confirmée.')
    }),
    panel: createBuildingPanel({ body, view, artwork, getState }, press),
    signature: undefined,
    listScroll: 0,
  }

  return session
}

function recallProject({ view, projects }: Session, state: ConstructionState) {
  view.project = projects.recall(state)
  if (!view.project) return

  const goal = findBuilding(state, view.project.id)
  if (!goal || goal.built) projects.remember(state, null)
}

export function show(
  session: Session,
  state: ConstructionState,
  route: UnlockRoute | null,
) {
  const { options, view } = session
  const target = route && findBuilding(state, route.id)
  if (route && !target) return

  view.unlockRoute = route
  if (target) view.project = projectFor(state, target)
  else recallProject(session, state)

  view.tab = 'unbuilt'
  view.filter = ''
  view.selected = view.project?.id ?? null
  view.lockedOpen = false
  view.projectExpanded = undefined
  session.signature = undefined
  options.openSheet('build', 'Bâtiments')
  update(session, options.getState())
  focus(sheetOf(options.body)?.querySelector('[data-ui=close-sheet]'))
  options.body.scrollTop = 0
}

import { startWait } from './timed-wait.mjs'
import type {
  BuildingArtwork,
  PreparedImage,
} from './town-building-artwork.mjs'
import type { ConstructionState, UnlockRoute } from './town-building-model.mjs'
import { sheetOf } from './town-building-panel.mjs'
import {
  clearConstruction,
  createSession,
  goBack,
  show,
  update,
} from './town-building-session.mjs'
import type {
  Session,
  TownBuildingMenuOptions,
} from './town-building-session.mjs'

export { nextBuildingPrerequisite } from './town-building-model.mjs'

export interface TownBuildingMenu extends Pick<
  BuildingArtwork,
  'warm' | 'artURL'
> {
  readonly open: (route?: UnlockRoute | null) => Promise<void>
  readonly update: (state: ConstructionState) => void
  readonly back: () => boolean
  readonly cancel: (resetProjects?: boolean) => UnlockRoute | null
}

const sheetNotes = [
  'buildingView',
  'buildingProject',
  'buildingCompleted',
  'buildingBack',
]

async function finishLoading(entries: readonly PreparedImage[]) {
  const limit = startWait(1600)
  await Promise.race([
    Promise.all(entries.map(({ done }) => done)),
    limit.finished,
  ])
  limit.cancel()
}

function watchSize(session: Session) {
  const { body, getState } = session.options
  const viewport = body.closest<HTMLElement>('#mobile-app')
  if (!viewport || typeof ResizeObserver === 'undefined') return

  const observer = new ResizeObserver(() => {
    if (viewport.dataset['sheet'] === 'build' && !sheetOf(body)?.hidden)
      update(session, getState())
  })
  observer.observe(viewport)
}

export function createTownBuildingMenu(
  options: TownBuildingMenuOptions,
): TownBuildingMenu {
  const { body, getState, canOpen } = options
  const session = createSession(options)
  const { view, artwork, projects, panel } = session
  let pending: symbol | null = null
  watchSize(session)

  return {
    warm: artwork.warm,
    artURL: artwork.artURL,
    update: (state) => update(session, state),
    back: () => goBack(session),
    async open(route = null) {
      const state = getState()
      if (!canOpen(route) || pending) return

      const request = Symbol('opening')
      pending = request
      const entries = artwork.warm(state)
      if (entries.some(({ ready }) => !ready)) await finishLoading(entries)

      if (pending !== request) return

      pending = null
      const current = getState()
      if (!canOpen(route) || current.townName !== state.townName) return

      show(session, current, route)
    },
    cancel(resetProjects = false) {
      pending = null
      panel.stop()
      const sheet = sheetOf(body)
      if (sheet) for (const name of sheetNotes) delete sheet.dataset[name]

      clearConstruction(session)
      panel.removeDock()
      const route = view.unlockRoute
      view.unlockRoute = null
      view.project = null
      if (resetProjects) projects.clear()

      return route
    },
  }
}

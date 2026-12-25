import { startWait } from './timed-wait.mjs'
import { sheetOf } from './town-building-panel.mjs'
import {
  clearConstruction,
  createSession,
  goBack,
  show,
  update,
} from './town-building-session.mjs'
export { nextBuildingPrerequisite } from './town-building-model.mjs'
const sheetNotes = [
  'buildingView',
  'buildingProject',
  'buildingCompleted',
  'buildingBack',
]
async function finishLoading(entries) {
  const limit = startWait(1600)
  await Promise.race([
    Promise.all(entries.map(({ done }) => done)),
    limit.finished,
  ])
  limit.cancel()
}
function watchSize(session) {
  const { body, getState } = session.options
  const viewport = body.closest('#mobile-app')
  if (!viewport || typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(() => {
    if (viewport.dataset['sheet'] === 'build' && !sheetOf(body)?.hidden)
      update(session, getState())
  })
  observer.observe(viewport)
}
export function createTownBuildingMenu(options) {
  const { body, getState, canOpen } = options
  const session = createSession(options)
  const { view, artwork, projects, panel } = session
  let pending = null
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

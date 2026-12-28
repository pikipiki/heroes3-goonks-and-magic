import { createStateStore } from './engine/state-store.mjs'
import {
  describeHeroArtifactCard,
  showsArtifactCard,
} from './hero-artifact-card-model.mjs'
import {
  disposeMaterialRoot,
  showHeroArtifactCard,
  updateScreen,
} from './ui/mui-runtime.mjs'
const ACTION_ATTRIBUTES = [
  'data-hero-move',
  'data-hero-combine',
  'data-hero-confirm-move',
  'data-hero-cancel',
]
export function createHeroArtifactCard(session, actions) {
  const detail = document.createElement('section')
  detail.className = 'hero-artifact-detail'
  detail.setAttribute('aria-live', 'polite')
  detail.translate = false
  const dock = document.createElement('div')
  dock.className = 'hero-artifact-actions ui-action-dock'
  dock.toggleAttribute('data-react-hero-artifact-dock', true)
  dock.toggleAttribute('data-ui-actions', true)
  dock.translate = false
  const state = createStateStore(describeHeroArtifactCard(session, false))
  let mounted = false
  let heroId
  function attachDock(visible) {
    if (visible && !dock.isConnected) {
      detail.after(dock)
    }
  }
  function mount(grid) {
    if (mounted || !showsArtifactCard(session)) {
      return
    }
    const next = describeHeroArtifactCard(session, actions.combinationPending())
    grid.after(detail)
    attachDock(next.controls.kind !== 'none')
    state.publish(next)
    showHeroArtifactCard(detail, { state, actions, dock })
    heroId = session.state.heroWindow?.id
    mounted = true
  }
  function refresh() {
    if (!mounted) {
      return
    }
    const next = describeHeroArtifactCard(session, actions.combinationPending())
    const hasActions = next.controls.kind !== 'none'
    attachDock(hasActions)
    updateScreen(() => state.publish(next))
    if (!hasActions) {
      dock.remove()
    }
  }
  function unmount() {
    if (!mounted) {
      return
    }
    mounted = false
    disposeMaterialRoot(detail, false)
    dock.remove()
    detail.remove()
  }
  function readFocus() {
    const active = dock.ownerDocument.activeElement
    const sameHero = session.state.heroWindow?.id === heroId
    const focusedAction = active !== null && dock.contains(active)
    if (!focusedAction || !sameHero) {
      return undefined
    }
    return ACTION_ATTRIBUTES.find((attribute) => active.hasAttribute(attribute))
  }
  function restoreFocus(attribute) {
    if (mounted && attribute !== undefined) {
      dock
        .querySelector(`button[${attribute}]:not([disabled])`)
        ?.focus({ preventScroll: true })
    }
  }
  return { mount, refresh, unmount, readFocus, restoreFocus }
}

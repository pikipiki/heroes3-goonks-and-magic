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
import type {
  HeroArtifactActions,
  HeroArtifactCardBoundary,
} from './hero-artifact-card.types.mjs'
import type { HeroSession } from './hero-sheet-data.mjs'

const ACTION_ATTRIBUTES = [
  'data-hero-move',
  'data-hero-combine',
  'data-hero-confirm-move',
  'data-hero-cancel',
]

export function createHeroArtifactCard(
  session: HeroSession,
  actions: HeroArtifactActions,
): HeroArtifactCardBoundary {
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
  let heroId: number | undefined

  function attachDock(visible: boolean): void {
    if (visible && !dock.isConnected) {
      detail.after(dock)
    }
  }

  function mount(grid: Element): void {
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

  function refresh(): void {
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

  function unmount(): void {
    if (!mounted) {
      return
    }

    mounted = false
    disposeMaterialRoot(detail, false)
    dock.remove()
    detail.remove()
  }

  function readFocus(): string | undefined {
    const active = dock.ownerDocument.activeElement
    const sameHero = session.state.heroWindow?.id === heroId
    const focusedAction = active !== null && dock.contains(active)
    if (!focusedAction || !sameHero) {
      return undefined
    }

    return ACTION_ATTRIBUTES.find((attribute) => active.hasAttribute(attribute))
  }

  function restoreFocus(attribute: string | undefined): void {
    if (mounted && attribute !== undefined) {
      dock
        .querySelector<HTMLButtonElement>(
          `button[${attribute}]:not([disabled])`,
        )
        ?.focus({ preventScroll: true })
    }
  }

  return { mount, refresh, unmount, readFocus, restoreFocus }
}

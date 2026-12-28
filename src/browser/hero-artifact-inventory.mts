import { createStateStore } from './engine/state-store.mjs'
import { showsArtifactCard } from './hero-artifact-card-model.mjs'
import { describeHeroArtifactInventory } from './hero-artifact-inventory-model.mjs'
import { heroOf } from './hero-sheet-data.mjs'
import {
  disposeMaterialRoot,
  showHeroArtifactInventory,
} from './ui/mui-runtime.mjs'
import type { HeroArtifactInventoryBoundary } from './hero-artifact-inventory.types.mjs'
import type { HeroSession } from './hero-sheet-data.mjs'

const FOCUS_SLOT = 'button[data-hero-slot]'
const INVENTORY_HOST = 'data-react-hero-artifact-inventory'

export function createHeroArtifactInventory(
  session: HeroSession,
  selectSlot: (slot: number) => void,
): HeroArtifactInventoryBoundary {
  let host: Element | null = null
  let heroKey: number | string | undefined
  let activeTab: string | undefined

  function mount(grid: Element): void {
    if (host || !showsArtifactCard(session)) {
      return
    }

    host = grid
    const hero = heroOf(session)
    heroKey = hero.id ?? hero.name
    activeTab = session.tab
    host.toggleAttribute(INVENTORY_HOST, true)
    const state = createStateStore(describeHeroArtifactInventory(session))

    showHeroArtifactInventory(grid, { state, selectSlot })
  }

  function unmount(): void {
    if (!host) {
      return
    }

    disposeMaterialRoot(host, false)
    host.removeAttribute(INVENTORY_HOST)
    host = null
  }

  function readFocus(): number | undefined {
    const focused = host?.ownerDocument.activeElement?.closest(FOCUS_SLOT)
    const hero = heroOf(session)
    const sameHero = (hero.id ?? hero.name) === heroKey
    const sameInventory = sameHero && activeTab === session.tab
    const focusedSlot = focused && host?.contains(focused)
    if (!focusedSlot || !sameInventory) {
      return undefined
    }

    const attribute = focused.getAttribute('data-hero-slot')
    const slot = attribute === null ? Number.NaN : Number(attribute)

    return Number.isFinite(slot) ? slot : undefined
  }

  function restoreFocus(slot: number | undefined): void {
    if (slot !== undefined) {
      host
        ?.querySelector<HTMLButtonElement>(
          `button[data-hero-slot="${slot}"]:not([disabled])`,
        )
        ?.focus({ preventScroll: true })
    }
  }

  return { mount, unmount, readFocus, restoreFocus }
}

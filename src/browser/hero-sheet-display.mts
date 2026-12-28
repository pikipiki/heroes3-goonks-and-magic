import type { HeroSession } from './hero-sheet-data.mjs'
import type {
  HeroSheetDisplay,
  HeroSheetDisplayOptions,
} from './hero-sheet-display.types.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export function createHeroSheetDisplay(
  { root, onViewChange }: HeroSheetDisplayOptions,
  mount: PanelMount,
  session: HeroSession,
  refreshDock: () => void,
): HeroSheetDisplay {
  let classic = false

  function show(): void {
    root.dataset['heroView'] = classic ? 'classic' : 'mobile'
    const showMobileSheet = !classic && session.state.mode === 'hero'
    mount.toggle(showMobileSheet)
  }

  function switchView(showClassicSheet: boolean): void {
    if (showClassicSheet) {
      session.destination = null
    }

    classic = showClassicSheet
    show()
    refreshDock()
    onViewChange()
  }

  function showClassic(): void {
    switchView(true)
  }

  function showMobile(): void {
    switchView(false)
  }

  function clear(): void {
    classic = false
    delete root.dataset['heroView']
  }

  return { show, showClassic, showMobile, clear }
}

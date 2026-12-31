import { disposeMaterialRoot, showBattleAim } from './ui/mui-runtime.mjs'
import type { AimPanelMount, BattleAimServices } from './battle-aim.types.mjs'

const SCREEN = '#mobile-app'
const COMMANDS = '.battle-panel'

export function createAimPanel(services: BattleAimServices): AimPanelMount {
  let panel: HTMLElement | undefined

  function close(): void {
    if (panel) {
      disposeMaterialRoot(panel, false)
      panel.remove()
      panel = undefined
    }
  }

  function follow(scene: HTMLElement, isWide: boolean): void {
    if (!services.source.read()) {
      close()

      return
    }

    const screen = scene.closest(SCREEN)
    const host = isWide ? screen?.querySelector(COMMANDS) : screen

    if (!host || panel?.parentElement === host) {
      return
    }

    close()
    panel = document.createElement('section')
    panel.className = 'battle-aim'
    panel.classList.toggle('battle-aim--tall', !isWide)
    host.append(panel)
    showBattleAim(panel, services)
  }

  return { follow, close }
}
